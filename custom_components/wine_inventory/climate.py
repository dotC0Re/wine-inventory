"""The rule of the cellar climate (B.8.13), with no Home Assistant imports.

The monitor in ``binary_sensor.py`` feeds readings in and asks for the result.
All times are passed in, so the rule is tested without a clock.

Each measured quantity (a "channel") moves through three states: fine, then
*pending* once a value is outside the range, then *active* once it has stayed
outside for the delay. Pending ends the moment a value is back inside. Active
ends only with hysteresis, so a value hovering at the limit does not flap.
A sensor with no valid data is a separate problem (``no_data``) after
``NO_DATA_AFTER``. The module only decides; reading the entities, timers and
the entity state are the monitor's business.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any

from .const import (
    CONF_CLIMATE_DELAY_MINUTES,
    CONF_CLIMATE_HUMIDITY_ENTITY,
    CONF_CLIMATE_HUMIDITY_MAX,
    CONF_CLIMATE_HUMIDITY_MIN,
    CONF_CLIMATE_TEMPERATURE_ENTITY,
    CONF_CLIMATE_TEMPERATURE_MAX,
    CONF_CLIMATE_TEMPERATURE_MIN,
    DEFAULT_CLIMATE_DELAY_MINUTES,
    DEFAULT_CLIMATE_HUMIDITY_MAX,
    DEFAULT_CLIMATE_HUMIDITY_MIN,
    DEFAULT_CLIMATE_TEMPERATURE_MAX,
    DEFAULT_CLIMATE_TEMPERATURE_MIN,
)

# Plausible readings; anything else is a sensor error and counts as no data.
TEMPERATURE_PLAUSIBLE = (-30.0, 60.0)
HUMIDITY_PLAUSIBLE = (0.0, 100.0)

# A value turns the problem off only when it is back inside by this much.
TEMPERATURE_HYSTERESIS = 0.5
HUMIDITY_HYSTERESIS = 2.0

# An unavailable or unknown sensor is a problem after this long.
NO_DATA_AFTER = timedelta(minutes=60)

REASONS = (
    "temperature_high",
    "temperature_low",
    "humidity_high",
    "humidity_low",
    "no_data",
)

TEMPERATURE = "temperature"
HUMIDITY = "humidity"

# Float comparisons at a limit use this slack, so 15.0 against a maximum of
# 15.0 (or a Fahrenheit round trip) never counts as outside by rounding error.
_EPSILON = 1e-9


def climate_configured(options: Mapping[str, Any]) -> bool:
    """Return whether a temperature sensor is chosen."""
    return bool(options.get(CONF_CLIMATE_TEMPERATURE_ENTITY))


def to_celsius(value: float, unit: str | None) -> float | None:
    """Convert a temperature to °C; other units are not understood."""
    if unit == "°C":
        return value
    if unit == "°F":
        return (value - 32) * 5 / 9
    if unit == "K":
        return value - 273.15
    return None


def from_celsius(value: float, unit: str) -> float:
    """Convert °C to °C, °F or K for showing."""
    if unit == "°F":
        return value * 9 / 5 + 32
    if unit == "K":
        return value + 273.15
    return value


def parse_reading(kind: str, state: str | None, unit: str | None) -> float | None:
    """Return °C or percent, or ``None`` for no data.

    No data is: no state, ``unknown``, ``unavailable``, a text, a unit that is
    not understood, and a value that no real sensor reports.

    ``float("nan")`` and ``"inf"`` parse without error, hence the finite check.
    Humidity is accepted only in ``%``; a sensor reporting a fraction would
    otherwise look like a permanently dry cellar. The ranges are stored in °C
    whatever unit the sensor or the user's HA system uses (B.8.13).
    """
    if state is None:
        return None
    try:
        value = float(state)
    except ValueError:
        return None
    if not math.isfinite(value):
        return None
    if kind == TEMPERATURE:
        value_c = to_celsius(value, unit)
        if value_c is None:
            return None
        low, high = TEMPERATURE_PLAUSIBLE
        return value_c if low <= value_c <= high else None
    if unit != "%":
        return None
    low, high = HUMIDITY_PLAUSIBLE
    return value if low <= value <= high else None


@dataclass(frozen=True, slots=True)
class ClimateConfig:
    """The ranges, the delay and which sensors are chosen."""

    temperature_entity: str | None
    humidity_entity: str | None
    temperature_min: float = DEFAULT_CLIMATE_TEMPERATURE_MIN
    temperature_max: float = DEFAULT_CLIMATE_TEMPERATURE_MAX
    humidity_min: float = DEFAULT_CLIMATE_HUMIDITY_MIN
    humidity_max: float = DEFAULT_CLIMATE_HUMIDITY_MAX
    delay_minutes: int = DEFAULT_CLIMATE_DELAY_MINUTES

    @classmethod
    def from_options(cls, options: Mapping[str, Any]) -> ClimateConfig:
        """Read the options, with the defaults of the contract.

        The humidity sensor is dropped without a temperature sensor, as the
        options flow does (B.8.13): the temperature sensor switches the climate on.
        """
        temperature = options.get(CONF_CLIMATE_TEMPERATURE_ENTITY) or None
        humidity = options.get(CONF_CLIMATE_HUMIDITY_ENTITY) or None

        def number(key: str, default: float) -> float:
            return float(options.get(key, default))

        return cls(
            temperature_entity=temperature,
            humidity_entity=humidity if temperature else None,
            temperature_min=number(
                CONF_CLIMATE_TEMPERATURE_MIN, DEFAULT_CLIMATE_TEMPERATURE_MIN
            ),
            temperature_max=number(
                CONF_CLIMATE_TEMPERATURE_MAX, DEFAULT_CLIMATE_TEMPERATURE_MAX
            ),
            humidity_min=number(
                CONF_CLIMATE_HUMIDITY_MIN, DEFAULT_CLIMATE_HUMIDITY_MIN
            ),
            humidity_max=number(
                CONF_CLIMATE_HUMIDITY_MAX, DEFAULT_CLIMATE_HUMIDITY_MAX
            ),
            delay_minutes=int(
                number(CONF_CLIMATE_DELAY_MINUTES, DEFAULT_CLIMATE_DELAY_MINUTES)
            ),
        )


@dataclass(frozen=True, slots=True)
class ClimateStatus:
    """The result: ``reason`` is ``None`` while everything is fine."""

    reason: str | None
    since: datetime | None
    # Every active reason with its own start, most important first.
    active: tuple[tuple[str, datetime], ...] = ()


def _side(value: float, low: float, high: float) -> str | None:
    if value > high + _EPSILON:
        return "high"
    if value < low - _EPSILON:
        return "low"
    return None


class _Channel:
    """One measured quantity with its waiting and active state.

    ``pending`` and ``active`` are never both set for a new problem: a value
    is pending until the delay has passed, then ``ClimateRule.evaluate``
    promotes it. ``since`` of the reported problem is the time the value first
    left the range, not the end of the delay (B.8.13).
    """

    def __init__(self, hysteresis: float) -> None:
        self.hysteresis = hysteresis
        self.value: float | None = None  # last valid value
        self.bad_since: datetime | None = None  # set while there is no data
        self.pending: str | None = None  # "high" or "low", waiting for the delay
        self.pending_since: datetime | None = None
        self.active: str | None = None  # "high" or "low", past the delay
        self.active_since: datetime | None = None

    def clear_problem(self) -> None:
        """Forget waiting and active."""
        self.pending = self.pending_since = None
        self.active = self.active_since = None

    def feed(
        self,
        value: float | None,
        now: datetime,
        low: float,
        high: float,
        warning: bool,
    ) -> None:
        """Take a new reading; ``None`` is no data."""
        if value is None:
            if self.bad_since is None:
                self.bad_since = now
            # A waiting value must stay outside for the delay with readings;
            # the wait starts anew when data returns. An active problem stays.
            self.pending = self.pending_since = None
            return
        self.bad_since = None
        self.value = value
        if not warning:
            return
        raw = _side(value, low, high)
        # Stored ranges may be narrow: never ask for more than half the width.
        hysteresis = min(self.hysteresis, (high - low) / 2)
        if self.active:
            if raw:
                # Still outside, possibly on the other side now; the start of
                # the problem is kept.
                self.active = raw
            elif (
                self.active == "high"
                and value <= high - hysteresis + _EPSILON
                or self.active == "low"
                and value >= low + hysteresis - _EPSILON
            ):
                self.active = self.active_since = None
            if self.active:
                self.pending = self.pending_since = None
                return
        if raw:
            # Keep the first time outside while the side stays the same, so
            # a stream of readings does not postpone the delay.
            if self.pending != raw:
                self.pending, self.pending_since = raw, now
        else:
            self.pending = self.pending_since = None


class ClimateRule:
    """Decide from the readings whether the climate is out of range.

    ``feed`` takes readings, ``evaluate`` promotes waiting values that have
    stayed outside for the delay and returns the status, ``next_check`` says
    when something changes without a new reading.
    """

    def __init__(
        self, config: ClimateConfig, now: datetime, warning: bool = True
    ) -> None:
        """Start without readings; the sensors count as missing from ``now``."""
        self._config = config
        self._warning = warning
        self._channels: dict[str, _Channel] = {
            TEMPERATURE: _Channel(TEMPERATURE_HYSTERESIS)
        }
        if config.humidity_entity:
            self._channels[HUMIDITY] = _Channel(HUMIDITY_HYSTERESIS)
        self._since: datetime | None = None
        for channel in self._channels.values():
            channel.bad_since = now

    @property
    def config(self) -> ClimateConfig:
        """Return the current ranges and delay."""
        return self._config

    @property
    def warning(self) -> bool:
        """Return whether the warning is on."""
        return self._warning

    @property
    def temperature(self) -> float | None:
        """Return the last valid temperature in °C."""
        return self._channels[TEMPERATURE].value

    @property
    def humidity(self) -> float | None:
        """Return the last valid humidity in percent."""
        channel = self._channels.get(HUMIDITY)
        return channel.value if channel else None

    def _range(self, kind: str) -> tuple[float, float]:
        config = self._config
        if kind == TEMPERATURE:
            return config.temperature_min, config.temperature_max
        return config.humidity_min, config.humidity_max

    def _delay(self) -> timedelta:
        return timedelta(minutes=self._config.delay_minutes)

    def feed(self, kind: str, value: float | None, now: datetime) -> None:
        """Take a reading of ``temperature`` or ``humidity`` (°C or %)."""
        channel = self._channels.get(kind)
        if channel is None:
            return
        low, high = self._range(kind)
        channel.feed(value, now, low, high, self._warning)

    def set_config(
        self,
        config: ClimateConfig,
        now: datetime,
        renamed: frozenset[str] = frozenset(),
    ) -> None:
        """Apply new ranges, delay and sensors.

        The readings are kept and judged again (new ranges may put a value in or
        out of range without a new reading). A channel whose entity changed
        starts empty; every other channel keeps its state, so a problem that
        continues keeps its start. A channel in ``renamed`` has the same sensor
        under a new entity ID and keeps its state as well.
        """
        old, self._config = self._config, config
        if (
            config.temperature_entity != old.temperature_entity
            and TEMPERATURE not in renamed
        ):
            self._channels[TEMPERATURE] = _Channel(TEMPERATURE_HYSTERESIS)
            self._channels[TEMPERATURE].bad_since = now
        if config.humidity_entity != old.humidity_entity and HUMIDITY not in renamed:
            if config.humidity_entity:
                self._channels[HUMIDITY] = _Channel(HUMIDITY_HYSTERESIS)
                self._channels[HUMIDITY].bad_since = now
            else:
                self._channels.pop(HUMIDITY, None)
        if not self._warning:
            return
        for kind, channel in self._channels.items():
            if channel.value is None:
                continue
            low, high = self._range(kind)
            if channel.bad_since is None:
                channel.feed(channel.value, now, low, high, True)
            elif _side(channel.value, low, high) is None:
                channel.clear_problem()

    def set_warning(self, on: bool, now: datetime) -> None:
        """Switch the warning. Turning it on starts every delay anew."""
        if on == self._warning:
            return
        self._warning = on
        self._since = None
        for kind, channel in self._channels.items():
            channel.clear_problem()
            if not on:
                continue
            if channel.bad_since is not None:
                channel.bad_since = now
            elif channel.value is not None:
                low, high = self._range(kind)
                raw = _side(channel.value, low, high)
                if raw:
                    channel.pending, channel.pending_since = raw, now

    def restore(
        self,
        reason: str | None,
        since: datetime | None,
        active: Mapping[str, datetime] | None = None,
    ) -> None:
        """Take over the state from before a restart; call before feeding.

        ``reason`` and ``since`` are the reported problem; ``active`` lists
        every active reason with its own start. Without this, a restart would
        end a running problem and start its delay anew, and a repeating
        notification would fire again. Restored problems still end through the
        normal hysteresis when the first reading arrives. Nothing is restored
        while the warning is off.
        """
        if not self._warning or reason not in REASONS or since is None:
            return
        self._since = since
        for item, start in {
            **(active or {}),
            reason: (active or {}).get(reason, since),
        }.items():
            if item == "no_data":
                for channel in self._channels.values():
                    channel.bad_since = start
                continue
            kind, _, side = item.partition("_")
            channel = self._channels.get(kind)
            if channel is not None and side in ("high", "low"):
                channel.active, channel.active_since = side, start

    def evaluate(self, now: datetime) -> ClimateStatus:
        """Promote waiting values past the delay and return the status.

        Call it after every reading and at the time ``next_check`` names: a
        value can become a problem with no reading at all, because the delay
        simply runs out. ``reason`` is the most important active one (the
        order of ``REASONS``); ``active`` lists all of them.
        """
        if not self._warning:
            return ClimateStatus(None, None)
        delay = self._delay()
        reasons: list[str] = []
        starts: list[datetime] = []
        begin: dict[str, datetime] = {}
        for kind, channel in self._channels.items():
            if (
                channel.pending
                and channel.pending_since is not None
                and now >= channel.pending_since + delay
            ):
                channel.active = channel.pending
                channel.active_since = channel.pending_since
                channel.pending = channel.pending_since = None
            if channel.active:
                reasons.append(f"{kind}_{channel.active}")
                if channel.active_since:
                    starts.append(channel.active_since)
                    begin[reasons[-1]] = channel.active_since
            if (
                channel.bad_since is not None
                and now - channel.bad_since >= NO_DATA_AFTER
            ):
                reasons.append("no_data")
                starts.append(channel.bad_since)
                begin["no_data"] = min(
                    channel.bad_since, begin.get("no_data", channel.bad_since)
                )
        if not reasons:
            self._since = None
            return ClimateStatus(None, None)
        if self._since is None:
            self._since = min(starts) if starts else now
        active = tuple(
            (item, begin.get(item, self._since)) for item in REASONS if item in reasons
        )
        return ClimateStatus(min(reasons, key=REASONS.index), self._since, active)

    def next_check(self, now: datetime) -> datetime | None:
        """Return when the status can change without a new reading.

        The earliest end of a delay or of the no-data wait, or None. The
        monitor sets one timer to this time, so there is no polling.
        """
        if not self._warning:
            return None
        times: list[datetime] = []
        for channel in self._channels.values():
            if channel.pending and channel.pending_since is not None:
                times.append(channel.pending_since + self._delay())
            if (
                channel.bad_since is not None
                and now - channel.bad_since < NO_DATA_AFTER
            ):
                times.append(channel.bad_since + NO_DATA_AFTER)
        return min(times) if times else None
