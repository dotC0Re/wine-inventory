"""The rule of the cellar climate (B.8.13) and its entities."""

from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock, patch

import pytest
import voluptuous as vol
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, State
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_system import US_CUSTOMARY_SYSTEM
from pytest_homeassistant_custom_component.common import (
    async_fire_time_changed,
    mock_restore_cache,
)

from custom_components.wine_inventory.climate import (
    HUMIDITY,
    TEMPERATURE,
    ClimateConfig,
    ClimateRule,
    climate_configured,
    parse_reading,
)
from custom_components.wine_inventory.const import DOMAIN

T0 = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)
CONFIG = ClimateConfig("sensor.t", "sensor.h")
PROBLEM = "binary_sensor.wine_inventory_climate_problem"
SWITCH = "switch.wine_inventory_climate_warning"


def minutes(n: float) -> datetime:
    return T0 + timedelta(minutes=n)


def rule(config: ClimateConfig = CONFIG, warning: bool = True) -> ClimateRule:
    return ClimateRule(config, T0, warning)


def reason(r: ClimateRule, at: float) -> str | None:
    return r.evaluate(minutes(at)).reason


# --- Readings ----------------------------------------------------------------


@pytest.mark.parametrize(
    ("kind", "state", "unit", "expected"),
    [
        (TEMPERATURE, "12.5", "°C", 12.5),
        (TEMPERATURE, "50", "°F", 10.0),
        (TEMPERATURE, "283.15", "K", 10.0),
        (TEMPERATURE, "12", "ppm", None),
        (TEMPERATURE, "12", None, None),
        (TEMPERATURE, "unknown", "°C", None),
        (TEMPERATURE, "unavailable", "°C", None),
        (TEMPERATURE, None, "°C", None),
        (TEMPERATURE, "nan", "°C", None),
        (TEMPERATURE, "61", "°C", None),
        (TEMPERATURE, "-31", "°C", None),
        (TEMPERATURE, "60", "°C", 60.0),
        (TEMPERATURE, "-30", "°C", -30.0),
        (HUMIDITY, "64", "%", 64.0),
        (HUMIDITY, "64", "g/m³", None),
        (HUMIDITY, "101", "%", None),
        (HUMIDITY, "-1", "%", None),
        (HUMIDITY, "0", "%", 0.0),
    ],
)
def test_parse_reading(kind, state, unit, expected) -> None:
    """Units are converted to °C; implausible values and other units are no data."""
    assert parse_reading(kind, state, unit) == expected


def test_config_defaults_and_configured() -> None:
    """The contract defaults apply; humidity needs a temperature sensor."""
    config = ClimateConfig.from_options({"climate_humidity_entity": "sensor.h"})
    assert config.humidity_entity is None
    assert (config.temperature_min, config.temperature_max) == (10, 15)
    assert (config.humidity_min, config.humidity_max) == (50, 80)
    assert config.delay_minutes == 30
    assert not climate_configured({})
    assert climate_configured({"climate_temperature_entity": "sensor.t"})


# --- Thresholds, delay and hysteresis -------------------------------------------


def test_inside_is_fine() -> None:
    """A value inside the range, also exactly on the limit, is no problem."""
    r = rule()
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert reason(r, 0) is None
    r.feed(TEMPERATURE, 15.0, minutes(1))
    assert reason(r, 100) is None


@pytest.mark.parametrize(
    ("kind", "value", "expected"),
    [
        (TEMPERATURE, 15.1, "temperature_high"),
        (TEMPERATURE, 9.9, "temperature_low"),
        (HUMIDITY, 80.5, "humidity_high"),
        (HUMIDITY, 49.0, "humidity_low"),
    ],
)
def test_outside_counts_only_after_the_delay(kind, value, expected) -> None:
    """A value must stay outside for the delay (30 minutes by default)."""
    r = rule()
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    r.feed(kind, value, minutes(10))
    assert reason(r, 10) is None
    assert reason(r, 39) is None
    assert r.next_check(minutes(10)) == minutes(40)
    status = r.evaluate(minutes(40))
    assert status.reason == expected
    assert status.since == minutes(10)


def test_returning_inside_cancels_the_wait() -> None:
    """A door opened for a short while does not count."""
    r = rule()
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    r.feed(TEMPERATURE, 16.0, minutes(5))
    r.feed(TEMPERATURE, 14.0, minutes(20))
    assert reason(r, 60) is None
    # Outside again: the delay starts anew.
    r.feed(TEMPERATURE, 16.0, minutes(70))
    assert reason(r, 99) is None
    assert reason(r, 100) == "temperature_high"


def test_hysteresis_keeps_the_problem_until_back_by_half_a_kelvin() -> None:
    """High ends at max - 0.5 K, low at min + 0.5 K, humidity by 2 points."""
    r = rule()
    r.feed(TEMPERATURE, 16.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert reason(r, 30) == "temperature_high"
    r.feed(TEMPERATURE, 14.8, minutes(31))  # inside, but not by 0.5 K
    assert reason(r, 31) == "temperature_high"
    r.feed(TEMPERATURE, 15.1, minutes(32))  # flapping at the limit
    assert reason(r, 33) == "temperature_high"
    r.feed(TEMPERATURE, 14.5, minutes(34))
    assert reason(r, 34) is None

    r.feed(TEMPERATURE, 9.0, minutes(40))
    assert reason(r, 70) == "temperature_low"
    r.feed(TEMPERATURE, 10.4, minutes(71))
    assert reason(r, 71) == "temperature_low"
    r.feed(TEMPERATURE, 10.5, minutes(72))
    assert reason(r, 72) is None

    r.feed(HUMIDITY, 85.0, minutes(80))
    assert reason(r, 110) == "humidity_high"
    r.feed(HUMIDITY, 79.0, minutes(111))
    assert reason(r, 111) == "humidity_high"
    r.feed(HUMIDITY, 78.0, minutes(112))
    assert reason(r, 112) is None


def test_first_applicable_reason_is_reported() -> None:
    """Temperature comes before humidity, and no data comes last."""
    r = rule()
    r.feed(TEMPERATURE, 20.0, T0)
    r.feed(HUMIDITY, 90.0, T0)
    status = r.evaluate(minutes(30))
    assert status.reason == "temperature_high"


def test_zero_delay_is_immediate() -> None:
    """A delay of 0 minutes turns the problem on with the reading."""
    r = rule(ClimateConfig("sensor.t", None, delay_minutes=0))
    r.feed(TEMPERATURE, 20.0, T0)
    assert reason(r, 0) == "temperature_high"


def test_temperature_only() -> None:
    """Without a humidity sensor only the temperature counts."""
    r = rule(ClimateConfig("sensor.t", None))
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 99.0, T0)
    assert reason(r, 300) is None
    assert r.humidity is None


# --- No data -------------------------------------------------------------------


def test_no_data_after_sixty_minutes() -> None:
    """A gap of 59 minutes is ignored, 60 minutes is a problem."""
    r = rule()
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    r.feed(TEMPERATURE, None, minutes(10))
    assert reason(r, 69) is None
    assert r.next_check(minutes(69)) == minutes(70)
    status = r.evaluate(minutes(70))
    assert status.reason == "no_data"
    assert status.since == minutes(10)
    # A valid value ends it.
    r.feed(TEMPERATURE, 12.0, minutes(80))
    assert reason(r, 80) is None


def test_missing_from_the_start_is_no_data_after_an_hour() -> None:
    """A sensor that never reports counts from the start."""
    r = rule()
    assert reason(r, 59) is None
    assert reason(r, 60) == "no_data"


def test_implausible_value_is_no_data() -> None:
    """A parsed ``None`` (sensor error) is handled like unavailable."""
    r = rule(ClimateConfig("sensor.t", None))
    r.feed(TEMPERATURE, parse_reading(TEMPERATURE, "85", "°C"), T0)
    assert reason(r, 61) == "no_data"


# --- Warning switch and restore -------------------------------------------------


def test_warning_off_turns_the_problem_off_and_on_restarts_the_delay() -> None:
    """Off: no problem. On while outside: the delay starts anew."""
    r = rule()
    r.feed(TEMPERATURE, 20.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert reason(r, 30) == "temperature_high"
    r.set_warning(False, minutes(31))
    assert reason(r, 31) is None
    assert r.next_check(minutes(31)) is None
    r.feed(TEMPERATURE, 21.0, minutes(40))
    assert reason(r, 100) is None
    assert r.temperature == 21.0  # values still follow
    r.set_warning(True, minutes(120))
    assert reason(r, 149) is None
    status = r.evaluate(minutes(150))
    assert status.reason == "temperature_high"
    assert status.since == minutes(120)


def test_warning_on_while_no_data_restarts_the_hour() -> None:
    """The one-hour wait for a missing sensor also starts anew."""
    r = rule(warning=False)
    assert reason(r, 90) is None
    r.set_warning(True, minutes(100))
    assert reason(r, 159) is None
    assert reason(r, 160) == "no_data"


def test_restore_keeps_the_reason_and_the_start() -> None:
    """After a restart the problem stays on with its old start (no second alert)."""
    r = rule()
    r.restore("temperature_high", minutes(-120))
    r.feed(TEMPERATURE, 17.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    status = r.evaluate(T0)
    assert status.reason == "temperature_high"
    assert status.since == minutes(-120)

    r = rule()
    r.restore("temperature_high", minutes(-120))
    r.feed(TEMPERATURE, 12.0, T0)
    assert reason(r, 0) is None

    r = rule()
    r.restore("no_data", minutes(-90))
    assert reason(r, 0) == "no_data"
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert reason(r, 0) is None


def test_set_config_judges_the_readings_again() -> None:
    """A wider range ends a waiting value; the delay can change."""
    r = rule()
    r.feed(TEMPERATURE, 16.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    r.set_config(ClimateConfig("sensor.t", "sensor.h", temperature_max=18.0), T0)
    assert reason(r, 60) is None
    r.set_config(
        ClimateConfig("sensor.t", "sensor.h", temperature_max=15.0), minutes(60)
    )
    assert reason(r, 89) is None
    assert reason(r, 90) == "temperature_high"


def test_none_during_the_delay_drops_the_wait() -> None:
    """I-3: a gap in the data restarts the delay; no problem after it."""
    r = rule()
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    r.feed(TEMPERATURE, 16.0, minutes(1))
    r.feed(TEMPERATURE, None, minutes(2))
    assert reason(r, 40) is None
    assert r.next_check(minutes(40)) == minutes(62)  # only no_data is waiting
    assert reason(r, 62) == "no_data"
    # Data returns outside: the delay starts anew.
    r.feed(TEMPERATURE, 16.0, minutes(70))
    assert reason(r, 99) is None
    assert reason(r, 100) == "temperature_high"


def test_none_keeps_an_active_problem() -> None:
    """An already active problem stays while the data is missing."""
    r = rule()
    r.feed(TEMPERATURE, 16.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert reason(r, 30) == "temperature_high"
    r.feed(TEMPERATURE, None, minutes(31))
    assert reason(r, 40) == "temperature_high"


def test_narrow_range_caps_the_hysteresis() -> None:
    """M-9: humidity 60-61 % ends at 60.5 %."""
    r = rule(ClimateConfig("sensor.t", "sensor.h", humidity_min=60, humidity_max=61))
    r.feed(TEMPERATURE, 12.0, T0)
    r.feed(HUMIDITY, 62.0, T0)
    assert reason(r, 30) == "humidity_high"
    r.feed(HUMIDITY, 60.5, minutes(31))
    assert reason(r, 31) is None


def test_set_config_keeps_the_channel_of_an_unchanged_entity() -> None:
    """I-1: swapping the humidity sensor leaves the temperature problem alone."""
    r = rule()
    r.feed(TEMPERATURE, 17.0, T0)
    r.feed(HUMIDITY, 65.0, T0)
    assert r.evaluate(minutes(30)).since == T0
    r.set_config(ClimateConfig("sensor.t", "sensor.h2"), minutes(40))
    status = r.evaluate(minutes(40))
    assert status.reason == "temperature_high"
    assert status.since == T0
    assert r.humidity is None  # the new channel starts empty
    r.set_config(ClimateConfig("sensor.t", None), minutes(41))
    assert r.evaluate(minutes(41)).reason == "temperature_high"
    r.set_config(ClimateConfig("sensor.t", "sensor.h"), minutes(42))
    assert r.evaluate(minutes(42)).reason == "temperature_high"


def test_restore_takes_every_active_reason() -> None:
    """I-1: two active problems come back, each with its own start."""
    r = rule()
    r.restore(
        "temperature_high",
        minutes(-120),
        {"temperature_high": minutes(-120), "humidity_low": minutes(-60)},
    )
    r.feed(TEMPERATURE, 17.0, T0)
    r.feed(HUMIDITY, 40.0, T0)
    status = r.evaluate(T0)
    assert status.reason == "temperature_high"
    assert status.active == (
        ("temperature_high", minutes(-120)),
        ("humidity_low", minutes(-60)),
    )
    r.feed(TEMPERATURE, 12.0, minutes(1))
    status = r.evaluate(minutes(1))
    assert status.reason == "humidity_low"
    assert status.since == minutes(-120)  # the problem continues


# --- Entities --------------------------------------------------------------------


async def configure(hass: HomeAssistant, entry, **options) -> None:
    """Set the climate options and wait for the reload."""
    hass.config_entries.async_update_entry(
        entry,
        options={
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_humidity_entity": "sensor.cellar_h",
            **options,
        },
    )
    await hass.async_block_till_done()


def set_sensors(hass: HomeAssistant, temperature="12.0", humidity="65") -> None:
    hass.states.async_set("sensor.cellar_t", temperature, {"unit_of_measurement": "°C"})
    hass.states.async_set("sensor.cellar_h", humidity, {"unit_of_measurement": "%"})


async def test_problem_follows_the_sensors(hass: HomeAssistant, entry, freezer) -> None:
    """Delay, attributes, recovery with hysteresis, no polling."""
    set_sensors(hass)
    await configure(hass, entry)
    state = hass.states.get(PROBLEM)
    assert state.state == "off"
    assert state.attributes["device_class"] == "problem"
    assert state.attributes["warning"] is True
    assert state.attributes["temperature"] == 12.0
    assert state.attributes["humidity"] == 65.0
    assert hass.states.get(SWITCH).state == "on"

    set_sensors(hass, temperature="17.0")
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "off"
    freezer.tick(timedelta(minutes=31))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "on"
    assert state.attributes["reason"] == "temperature_high"
    assert state.attributes["since"] is not None
    assert state.attributes["temperature"] == 17.0

    set_sensors(hass, temperature="14.7")
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "on"
    set_sensors(hass, temperature="14.4")
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "off"
    assert state.attributes["reason"] is None


async def test_no_data_after_an_hour(hass: HomeAssistant, entry, freezer) -> None:
    """Unavailable for an hour turns the problem on with the reason no_data."""
    set_sensors(hass)
    await configure(hass, entry)
    hass.states.async_set("sensor.cellar_t", "unavailable")
    await hass.async_block_till_done()
    freezer.tick(timedelta(minutes=59))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "off"
    freezer.tick(timedelta(minutes=2))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "on"
    assert state.attributes["reason"] == "no_data"


async def test_switch_off_writes_off_and_warning_false_at_once(
    hass: HomeAssistant, entry, freezer
) -> None:
    """The off state already carries warning False (the blueprint reads it)."""
    set_sensors(hass, temperature="17.0")
    await configure(hass, entry, climate_delay_minutes=0)
    assert hass.states.get(PROBLEM).state == "on"
    assert hass.states.get(PROBLEM).attributes["warning"] is True

    changes = []

    def record(event) -> None:
        if event.data["entity_id"] == PROBLEM:
            changes.append(event.data["new_state"])

    hass.bus.async_listen("state_changed", record)
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": SWITCH}, blocking=True
    )
    await hass.async_block_till_done()
    assert len(changes) == 1
    assert changes[0].state == "off"
    assert changes[0].attributes["warning"] is False

    # Back on while the value is still outside: the delay starts anew.
    await configure(hass, entry, climate_delay_minutes=30)
    await hass.services.async_call(
        "switch", "turn_on", {"entity_id": SWITCH}, blocking=True
    )
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "off"
    assert hass.states.get(PROBLEM).attributes["warning"] is True
    freezer.tick(timedelta(minutes=31))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "on"


async def test_restart_restores_problem_and_switch(hass: HomeAssistant) -> None:
    """A restart during a problem keeps on and since; the switch keeps off."""
    from tests.conftest import set_up_first_entry

    since = "2026-12-08T09:00:00+00:00"
    mock_restore_cache(
        hass,
        [
            State(
                PROBLEM,
                "on",
                {"reason": "temperature_high", "since": since},
            ),
            State(SWITCH, "on"),
        ],
    )
    set_sensors(hass, temperature="17.0")
    first = await set_up_first_entry(hass)
    hass.config_entries.async_update_entry(
        first,
        options={"climate_temperature_entity": "sensor.cellar_t"},
    )
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "on"
    assert state.attributes["since"] == since


# --- Options flow ----------------------------------------------------------------


async def open_climate(hass: HomeAssistant, entry):
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    assert flow["type"] is FlowResultType.MENU
    assert flow["menu_options"] == ["ai", "climate"]
    return await hass.config_entries.options.async_configure(
        flow["flow_id"], {"next_step_id": "climate"}
    )


async def test_options_flow_validation_and_merge(hass: HomeAssistant, entry) -> None:
    """Errors name the field; a good form merges with the AI options."""
    hass.config_entries.async_update_entry(entry, options={"ai_entity": "ai_task.x"})
    form = await open_climate(hass, entry)
    assert form["step_id"] == "climate"
    flow_id = form["flow_id"]
    configure_step = hass.config_entries.options.async_configure

    result = await configure_step(
        flow_id,
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": 12,
            "climate_temperature_max": 12.5,
            "climate_humidity_min": 60,
            "climate_humidity_max": 63,
        },
    )
    assert result["errors"] == {
        "climate_temperature_max": "climate_range_too_narrow",
        "climate_humidity_max": "climate_range_too_narrow",
    }

    result = await configure_step(
        flow_id,
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": 15,
            "climate_temperature_max": 10,
            "climate_humidity_min": 80,
            "climate_humidity_max": 50,
        },
    )
    assert result["errors"] == {
        "climate_temperature_max": "climate_range_invalid",
        "climate_humidity_max": "climate_range_invalid",
    }

    result = await configure_step(
        flow_id,
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": -5,
            "climate_temperature_max": 40,
            "climate_humidity_min": 50,
            "climate_humidity_max": 80,
        },
    )
    assert result["errors"] == {
        "climate_temperature_min": "climate_value_out_of_bounds",
        "climate_temperature_max": "climate_value_out_of_bounds",
    }

    result = await configure_step(
        flow_id,
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": 11,
            "climate_temperature_max": 16,
            "climate_delay_minutes": 10,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    options = dict(entry.options)
    enabled_at = options.pop("climate_enabled_at")
    assert dt_util.parse_datetime(enabled_at) is not None
    assert options == {
        "ai_entity": "ai_task.x",
        "climate_temperature_entity": "sensor.cellar_t",
        "climate_temperature_min": 11.0,
        "climate_temperature_max": 16.0,
        "climate_humidity_min": 50.0,
        "climate_humidity_max": 80.0,
        "climate_delay_minutes": 10,
    }

    # The AI step keeps the climate options.
    flow = await hass.config_entries.options.async_init(entry.entry_id)
    flow = await hass.config_entries.options.async_configure(
        flow["flow_id"], {"next_step_id": "ai"}
    )
    result = await hass.config_entries.options.async_configure(flow["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entry.options["climate_temperature_entity"] == "sensor.cellar_t"
    assert entry.options["climate_enabled_at"] == enabled_at
    assert "ai_entity" not in entry.options


async def test_clearing_the_temperature_sensor_switches_the_climate_off(
    hass: HomeAssistant, entry
) -> None:
    """The humidity sensor goes with it; no error."""
    set_sensors(hass)
    await configure(hass, entry)
    form = await open_climate(hass, entry)
    result = await hass.config_entries.options.async_configure(
        form["flow_id"], {"climate_humidity_entity": "sensor.cellar_h"}
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert "climate_temperature_entity" not in entry.options
    assert "climate_humidity_entity" not in entry.options
    assert hass.states.get(PROBLEM) is None


async def test_options_flow_in_fahrenheit(hass: HomeAssistant, entry) -> None:
    """Ranges are entered and shown in °F and stored in °C."""
    hass.config.units = US_CUSTOMARY_SYSTEM
    form = await open_climate(hass, entry)
    defaults = {
        str(key): key.default()
        for key in form["data_schema"].schema
        if key.default is not vol.UNDEFINED
    }
    assert defaults["climate_temperature_min"] == 50.0
    assert defaults["climate_temperature_max"] == 59.0

    result = await hass.config_entries.options.async_configure(
        form["flow_id"],
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": 50,
            "climate_temperature_max": 95,  # 35 °C
        },
    )
    assert result["errors"] == {
        "climate_temperature_max": "climate_value_out_of_bounds"
    }

    result = await hass.config_entries.options.async_configure(
        form["flow_id"],
        {
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_temperature_min": 50,
            "climate_temperature_max": 59,
        },
    )
    assert result["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.options["climate_temperature_min"] == 10.0
    assert entry.options["climate_temperature_max"] == 15.0


async def test_reload_only_when_the_climate_flips(hass: HomeAssistant, entry) -> None:
    """No entities until configured; on and off reload once each.

    Range and delay changes apply live: a wider range ends a problem.
    """
    registry = er.async_get(hass)
    for entity_id in (PROBLEM, SWITCH):
        assert hass.states.get(entity_id) is None
        assert registry.async_get(entity_id) is None
    set_sensors(hass, temperature="17.0")
    reloads = []
    original = hass.config_entries.async_reload

    async def counting(entry_id):
        reloads.append(entry_id)
        return await original(entry_id)

    hass.config_entries.async_reload = counting
    await configure(hass, entry, climate_delay_minutes=0)
    assert len(reloads) == 1
    assert hass.states.get(PROBLEM).state == "on"
    assert hass.states.get(SWITCH) is not None

    await configure(hass, entry, climate_temperature_max=20.0, climate_delay_minutes=5)
    assert len(reloads) == 1
    assert entry.state is ConfigEntryState.LOADED
    assert hass.states.get(PROBLEM).state == "off"

    hass.config_entries.async_update_entry(entry, options={})
    await hass.async_block_till_done()
    assert len(reloads) == 2
    for entity_id in (PROBLEM, SWITCH):
        assert hass.states.get(entity_id) is None
        assert registry.async_get(entity_id) is None


async def test_repair_issue_for_a_missing_entity(hass: HomeAssistant, entry) -> None:
    """The issue exists only while a chosen entity does not exist."""
    set_sensors(hass)
    await configure(hass, entry)
    issues = ir.async_get(hass)
    assert issues.async_get_issue(DOMAIN, "climate_entity_missing") is None

    hass.states.async_remove("sensor.cellar_h")
    await hass.async_block_till_done()
    issue = issues.async_get_issue(DOMAIN, "climate_entity_missing")
    assert issue is not None
    assert not issue.is_fixable

    set_sensors(hass)
    await hass.async_block_till_done()
    assert issues.async_get_issue(DOMAIN, "climate_entity_missing") is None


# --- WebSocket ----------------------------------------------------------------------


async def test_ws_climate(hass: HomeAssistant, entry, connect) -> None:
    """Not configured, configured, and in °F."""
    panel = await connect()
    result = await panel.ok("climate")
    assert result["configured"] is False
    assert result["temperature_entity"] is None
    assert result["problem_entity"] is None

    set_sensors(hass)
    await configure(hass, entry, climate_temperature_min=10.0, climate_delay_minutes=20)
    assert await panel.ok("climate") == {
        "configured": True,
        "temperature_entity": "sensor.cellar_t",
        "humidity_entity": "sensor.cellar_h",
        "temperature_min": 10.0,
        "temperature_max": 15.0,
        "temperature_unit": "°C",
        "humidity_min": 50.0,
        "humidity_max": 80.0,
        "delay_minutes": 20,
        "problem_entity": PROBLEM,
        "warning_entity": SWITCH,
    }

    hass.config.units = US_CUSTOMARY_SYSTEM
    result = await panel.ok("climate")
    assert result["temperature_unit"] == "°F"
    assert (result["temperature_min"], result["temperature_max"]) == (50.0, 59.0)


async def test_ws_climate_warning_and_permissions(
    hass: HomeAssistant, entry, connect
) -> None:
    """Everyone may read; booking users switch; read-only users may not."""
    from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER

    from tests.test_websocket_api import token_for

    admin = await connect()
    await admin.error("not_found", "climate_warning", on=False)

    set_sensors(hass)
    await configure(hass, entry)
    await admin.error("invalid_input", "climate_warning")
    await admin.error("invalid_input", "climate_warning", on="no")

    user = await connect(await token_for(hass, GROUP_ID_USER))
    assert await user.ok("climate_warning", on=False) == {"on": False}
    assert hass.states.get(SWITCH).state == "off"
    assert hass.states.get(PROBLEM).attributes["warning"] is False
    assert await user.ok("climate_warning", on=True) == {"on": True}
    assert hass.states.get(SWITCH).state == "on"

    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    assert (await reader.ok("climate"))["configured"] is True
    await reader.error("forbidden", "climate_warning", on=False)
    assert hass.states.get(SWITCH).state == "on"


async def test_swapping_the_humidity_sensor_keeps_the_problem(
    hass: HomeAssistant, entry
) -> None:
    """I-1: no off state, no change of since, while the problem continues."""
    set_sensors(hass, temperature="17.0")
    await configure(hass, entry, climate_delay_minutes=0)
    before = hass.states.get(PROBLEM)
    assert before.state == "on"
    hass.states.async_set("sensor.other_h", "60", {"unit_of_measurement": "%"})

    changes = []

    def record(event) -> None:
        if event.data["entity_id"] == PROBLEM:
            changes.append(event.data["new_state"])

    hass.bus.async_listen("state_changed", record)
    await configure(
        hass,
        entry,
        climate_delay_minutes=0,
        climate_humidity_entity="sensor.other_h",
    )
    assert changes
    assert all(change.state == "on" for change in changes)
    after = hass.states.get(PROBLEM)
    assert after.state == "on"
    assert after.attributes["since"] == before.attributes["since"]
    assert after.attributes["humidity"] == 60.0


async def test_restart_with_two_problems_restores_both(hass: HomeAssistant) -> None:
    """I-1: both reasons come back after a restart."""
    from tests.conftest import set_up_first_entry

    since = "2026-12-08T09:00:00+00:00"
    later = "2026-12-08T10:00:00+00:00"
    mock_restore_cache(
        hass,
        [
            State(
                PROBLEM,
                "on",
                {
                    "reason": "temperature_high",
                    "since": since,
                    "active": [
                        {"reason": "temperature_high", "since": since},
                        {"reason": "humidity_low", "since": later},
                    ],
                },
            ),
            State(SWITCH, "on"),
        ],
    )
    set_sensors(hass, temperature="17.0", humidity="40")
    first = await set_up_first_entry(hass)
    hass.config_entries.async_update_entry(
        first,
        options={
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_humidity_entity": "sensor.cellar_h",
        },
    )
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "on"
    assert state.attributes["active"] == [
        {"reason": "temperature_high", "since": since},
        {"reason": "humidity_low", "since": later},
    ]
    # The temperature returns: the second problem continues, no false recovery.
    set_sensors(hass, temperature="12.0", humidity="40")
    await hass.async_block_till_done()
    state = hass.states.get(PROBLEM)
    assert state.state == "on"
    assert state.attributes["reason"] == "humidity_low"
    assert state.attributes["since"] == since


async def test_a_failing_switch_is_an_error_with_a_translation(
    hass: HomeAssistant, entry, connect
) -> None:
    """N-1: the service call can fail; the panel gets a key, the diagnostics a code."""
    from unittest.mock import patch

    from homeassistant.exceptions import ServiceNotFound

    set_sensors(hass)
    await configure(hass, entry)
    admin = await connect()

    with patch.object(
        type(hass.services),
        "async_call",
        side_effect=ServiceNotFound("switch", "turn_on"),
    ):
        error = await admin.error_response("not_found", "climate_warning", on=True)

    assert error["translation_key"] == "climate_warning_failed"
    assert list(entry.runtime_data.error_codes) == ["not_found"]
    assert hass.states.get(SWITCH).state == "on"


async def test_renamed_sensor_is_followed(hass: HomeAssistant, entry, freezer) -> None:
    """I-1: a renamed source sensor moves into the options, no gap, no repair."""
    registry = er.async_get(hass)
    registry.async_get_or_create(
        "sensor", "test", "cellar_t", suggested_object_id="cellar_t"
    )
    set_sensors(hass, temperature="17.0")
    await configure(hass, entry, climate_delay_minutes=5)
    freezer.tick(timedelta(minutes=6))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    before = hass.states.get(PROBLEM)
    assert before.state == "on"

    # With a delay, a channel that started anew would turn the problem off.
    registry.async_update_entity("sensor.cellar_t", new_entity_id="sensor.keller_t")
    hass.states.async_remove("sensor.cellar_t")
    hass.states.async_set("sensor.keller_t", "17.0", {"unit_of_measurement": "°C"})
    await hass.async_block_till_done()
    assert entry.options["climate_temperature_entity"] == "sensor.keller_t"
    assert entry.options["climate_humidity_entity"] == "sensor.cellar_h"
    after = hass.states.get(PROBLEM)
    assert after.state == "on"
    assert after.attributes["since"] == before.attributes["since"]
    assert ir.async_get(hass).async_get_issue(DOMAIN, "climate_entity_missing") is None

    hass.states.async_set("sensor.keller_t", "12.0", {"unit_of_measurement": "°C"})
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "off"
    freezer.tick(timedelta(minutes=61))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).attributes["reason"] != "no_data"


async def test_switching_the_climate_on_again_starts_fresh(
    hass: HomeAssistant, entry
) -> None:
    """M-4: the problem of before the switch-off is not restored."""
    set_sensors(hass, temperature="17.0")
    await configure(hass, entry, climate_delay_minutes=0)
    assert hass.states.get(PROBLEM).state == "on"
    hass.config_entries.async_update_entry(entry, options={})
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM) is None

    set_sensors(hass, temperature="14.7")  # inside the hysteresis band
    form = await open_climate(hass, entry)
    await hass.config_entries.options.async_configure(
        form["flow_id"],
        {"climate_temperature_entity": "sensor.cellar_t", "climate_delay_minutes": 0},
    )
    await hass.async_block_till_done()
    assert hass.states.get(PROBLEM).state == "off"
    enabled_at = entry.options["climate_enabled_at"]

    # Changing the climate while it is on keeps the moment it was switched on.
    form = await open_climate(hass, entry)
    await hass.config_entries.options.async_configure(
        form["flow_id"],
        {"climate_temperature_entity": "sensor.cellar_t", "climate_delay_minutes": 5},
    )
    await hass.async_block_till_done()
    assert entry.options["climate_enabled_at"] == enabled_at


async def test_started_callback_is_released_with_the_entity(
    hass: HomeAssistant, entry
) -> None:
    """M-7: removing the entity cancels its wait for the start of Home Assistant."""
    release = MagicMock()
    with patch(
        "custom_components.wine_inventory.binary_sensor.async_at_started",
        return_value=release,
    ):
        set_sensors(hass)
        await configure(hass, entry)
        release.assert_not_called()
        hass.config_entries.async_update_entry(entry, options={})
        await hass.async_block_till_done()
    release.assert_called_once()
