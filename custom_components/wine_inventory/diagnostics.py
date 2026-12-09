"""Diagnostics download (B.8.13).

Everything is built from explicit accessors that return numbers, booleans,
``None`` and fixed words. The stored objects are never walked: a new field is
private until someone adds it here.

The same rule holds for text that comes from outside: an entity ID, a unit or
a reason is reported only if it is on a fixed list, otherwise as ``other`` or
``None``. The error codes it reports are collected by ``runtime``.
"""

from __future__ import annotations

import json
import statistics
from pathlib import Path
from typing import Any, Final

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.components.diagnostics.util import entity_entry_as_dict
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.const import __version__ as HA_VERSION
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.storage import STORAGE_DIR
from homeassistant.loader import async_get_integration

from .ai import supports_attachments
from .const import (
    CLIMATE_PROBLEM_UNIQUE_ID,
    CLIMATE_WARNING_UNIQUE_ID,
    CONF_AI_ENTITY,
    CONF_AI_FALLBACK_ENTITY,
    CONF_CLIMATE_DELAY_MINUTES,
    CONF_CLIMATE_HUMIDITY_ENTITY,
    CONF_CLIMATE_HUMIDITY_MAX,
    CONF_CLIMATE_HUMIDITY_MIN,
    CONF_CLIMATE_TEMPERATURE_ENTITY,
    CONF_CLIMATE_TEMPERATURE_MAX,
    CONF_CLIMATE_TEMPERATURE_MIN,
    CONF_CREATE_EMPTY,
    DEFAULT_CLIMATE_DELAY_MINUTES,
    DEFAULT_CLIMATE_HUMIDITY_MAX,
    DEFAULT_CLIMATE_HUMIDITY_MIN,
    DEFAULT_CLIMATE_TEMPERATURE_MAX,
    DEFAULT_CLIMATE_TEMPERATURE_MIN,
    DOMAIN,
)
from .model import (
    EXPORT_FORMAT_VERSION,
    MAX_ACQUISITIONS,
    MAX_CONSUMPTION,
    MAX_OPENED,
    MAX_WINES,
)
from .storage import STORAGE_KEY, STORAGE_MINOR_VERSION, STORAGE_VERSION

CLIMATE_TEMPERATURE_ENTITY: Final = CONF_CLIMATE_TEMPERATURE_ENTITY
CLIMATE_HUMIDITY_ENTITY: Final = CONF_CLIMATE_HUMIDITY_ENTITY
CLIMATE_RANGES: Final = {
    "temperature_min": (CONF_CLIMATE_TEMPERATURE_MIN, DEFAULT_CLIMATE_TEMPERATURE_MIN),
    "temperature_max": (CONF_CLIMATE_TEMPERATURE_MAX, DEFAULT_CLIMATE_TEMPERATURE_MAX),
    "humidity_min": (CONF_CLIMATE_HUMIDITY_MIN, DEFAULT_CLIMATE_HUMIDITY_MIN),
    "humidity_max": (CONF_CLIMATE_HUMIDITY_MAX, DEFAULT_CLIMATE_HUMIDITY_MAX),
    "delay_minutes": (CONF_CLIMATE_DELAY_MINUTES, DEFAULT_CLIMATE_DELAY_MINUTES),
}
CLIMATE_REASONS: Final = frozenset(
    {"temperature_high", "temperature_low", "humidity_high", "humidity_low", "no_data"}
)
UNITS: Final = frozenset({"°C", "°F", "K", "%"})

# Options that are only reported as set or not set.
OPTION_KEYS: Final = (
    CONF_AI_ENTITY,
    CONF_AI_FALLBACK_ENTITY,
    CLIMATE_TEMPERATURE_ENTITY,
    CLIMATE_HUMIDITY_ENTITY,
    *(key for key, _ in CLIMATE_RANGES.values()),
)

# Second line of defence: the entity entries are copied by an allow-list
# (``ENTITY_KEYS``) and then redacted again, so an entity ID that slips into a
# kept field is still hidden.
TO_REDACT: Final = {
    CONF_AI_ENTITY,
    CONF_AI_FALLBACK_ENTITY,
    CLIMATE_TEMPERATURE_ENTITY,
    CLIMATE_HUMIDITY_ENTITY,
    "entity_id",
    "unique_id",
}
# The only keys of an entity registry entry that are kept.
ENTITY_KEYS: Final = (
    "entity_id",
    "unique_id",
    "platform",
    "translation_key",
    "entity_category",
    "device_class",
    "original_device_class",
    "unit_of_measurement",
    "disabled_by",
    "hidden_by",
    "has_entity_name",
    "supported_features",
)


def _number(value: Any) -> int | float | None:
    """Return a number, or ``None`` for anything else; ``bool`` is no number."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return value


def _state_word(hass: HomeAssistant, entity_id: str | None) -> str:
    """Return ``available``, ``unavailable`` or ``missing``."""
    state = hass.states.get(entity_id) if isinstance(entity_id, str) else None
    if state is None:
        return "missing"
    return "unavailable" if state.state == STATE_UNAVAILABLE else "available"


def _switch_word(hass: HomeAssistant, entity_id: str | None) -> str:
    """Return ``on``, ``off``, ``unavailable``, ``unknown`` or ``missing``."""
    state = hass.states.get(entity_id) if entity_id else None
    if state is None:
        return "missing"
    if state.state in ("on", "off", STATE_UNAVAILABLE):
        return state.state
    return "unknown"


def _sensor_info(hass: HomeAssistant, entity_id: str | None) -> dict[str, Any] | None:
    """Describe a chosen climate sensor without its ID or its value."""
    if not entity_id:
        return None
    state = hass.states.get(entity_id) if isinstance(entity_id, str) else None
    if state is None:
        return {"state_kind": "missing", "unit": None}
    if state.state == STATE_UNAVAILABLE:
        kind = "unavailable"
    elif state.state == STATE_UNKNOWN:
        kind = "unknown"
    else:
        try:
            float(state.state)
        except ValueError:
            kind = "unknown"
        else:
            kind = "numeric"
    unit = state.attributes.get("unit_of_measurement")
    return {
        "state_kind": kind,
        "unit": None if unit is None else (unit if unit in UNITS else "other"),
    }


def _climate(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    """Describe the cellar climate: setup, state words and the reason (B.8.13).

    The entities are found by unique ID, so renamed ones are still found. The
    ranges are reported only while the climate is configured.
    """
    options = entry.options
    temperature = options.get(CLIMATE_TEMPERATURE_ENTITY)
    humidity = options.get(CLIMATE_HUMIDITY_ENTITY)
    configured = bool(temperature)
    result: dict[str, Any] = {
        "configured": configured,
        "humidity_configured": configured and bool(humidity),
    }
    for name, (key, default) in CLIMATE_RANGES.items():
        number = _number(options.get(key, default))
        result[name] = number if configured else None
    registry = er.async_get(hass)
    problem_id = registry.async_get_entity_id(
        "binary_sensor", DOMAIN, CLIMATE_PROBLEM_UNIQUE_ID
    )
    warning_id = registry.async_get_entity_id(
        "switch", DOMAIN, CLIMATE_WARNING_UNIQUE_ID
    )
    problem = hass.states.get(problem_id) if problem_id else None
    reason = problem.attributes.get("reason") if problem else None
    result.update(
        {
            "problem": _switch_word(hass, problem_id),
            "warning": _switch_word(hass, warning_id),
            "reason": reason if reason in CLIMATE_REASONS else None,
            "temperature_sensor": _sensor_info(hass, temperature),
            "humidity_sensor": (
                _sensor_info(hass, humidity) if configured and humidity else None
            ),
        }
    )
    return result


def _ai(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    """Describe the AI entities without their IDs: platform, state, photo support."""
    registry = er.async_get(hass)
    result: dict[str, Any] = {}
    for name, key in (
        ("primary", CONF_AI_ENTITY),
        ("fallback", CONF_AI_FALLBACK_ENTITY),
    ):
        entity_id = entry.options.get(key)
        configured = bool(entity_id) and isinstance(entity_id, str)
        registered = registry.async_get(entity_id) if configured else None
        result[name] = {
            "configured": configured,
            "platform": registered.platform if registered else None,
            "state": _state_word(hass, entity_id),
            "supports_photo": configured and supports_attachments(hass, entity_id),
        }
    return result


def _entities(hass: HomeAssistant, entry: ConfigEntry) -> list[dict[str, Any]]:
    """Return the registry entries of this integration, reduced and redacted.

    Enum values are turned into their text, as the download is JSON.
    """
    registry = er.async_get(hass)
    entries = []
    for item in er.async_entries_for_config_entry(registry, entry.entry_id):
        full = entity_entry_as_dict(item)
        kept = {key: full.get(key) for key in ENTITY_KEYS}
        for key in ("disabled_by", "hidden_by"):
            if kept[key] is not None:
                kept[key] = getattr(kept[key], "value", str(kept[key]))
        if kept["entity_category"] is not None:
            kept["entity_category"] = getattr(
                kept["entity_category"], "value", str(kept["entity_category"])
            )
        entries.append(async_redact_data(kept, TO_REDACT))
    return entries


def _issues(hass: HomeAssistant) -> list[str]:
    """Return the IDs of this integration's active repair issues, no more."""
    return sorted(
        issue.issue_id
        for (domain, _), issue in ir.async_get(hass).issues.items()
        if domain == DOMAIN and issue.active
    )


def _stored_facts(path: Path) -> tuple[int | None, int | None]:
    """Return the size of the file and the minor version written in it.

    Blocking file access: call it in the executor. A missing or damaged file
    gives ``(None, None)``, so the download still works when the store is the
    very thing that is broken. The minor version is the export format.
    """
    try:
        size = path.stat().st_size
        with path.open(encoding="utf-8") as handle:
            minor = json.load(handle).get("minor_version")
    except OSError, ValueError, AttributeError:
        return None, None
    return size, minor if isinstance(minor, int) else None


def _timings(facts: dict[str, Any]) -> dict[str, Any]:
    """Return rounded milliseconds of the setup and of the last saves."""
    saves = facts["save_ms"]
    return {
        "storage_load": round(facts["setup_ms"].get("storage_load", 0)),
        "knowledge_load": round(facts["setup_ms"].get("knowledge_load", 0)),
        "saves_measured": len(saves),
        "save_median": round(statistics.median(saves)) if saves else None,
        "save_max": round(max(saves)) if saves else None,
    }


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: ConfigEntry
) -> dict[str, Any]:
    """Return what a bug report needs and nothing the household owns.

    Works for an entry that failed to load: ``runtime_data`` is then missing
    and the parts that depend on it are ``None``, which is when a report is
    needed most.
    """
    integration = await async_get_integration(hass, DOMAIN)
    size, found_minor = await hass.async_add_executor_job(
        _stored_facts, Path(hass.config.path(STORAGE_DIR, STORAGE_KEY))
    )
    inventory = getattr(entry, "runtime_data", None)
    facts = inventory.diagnostics() if inventory is not None else None
    knowledge = inventory.knowledge if inventory is not None else None
    local_db = knowledge is not None and knowledge.local_db is not None
    if local_db:
        local_db = await hass.async_add_executor_job(knowledge.local_db.is_file)

    return {
        "integration": {
            "version": str(integration.version),
            "home_assistant_version": HA_VERSION,
            "loaded": entry.state is ConfigEntryState.LOADED,
            "store_version": STORAGE_VERSION,
            "store_minor_version_expected": STORAGE_MINOR_VERSION,
            "store_minor_version_found": found_minor,
            "export_format": EXPORT_FORMAT_VERSION,
        },
        "counts": facts["counts"] if facts else None,
        "limits": {
            "wines": MAX_WINES,
            "consumption_entries": MAX_CONSUMPTION,
            "acquisition_entries": MAX_ACQUISITIONS,
            "opened_bottles": MAX_OPENED,
        },
        "revision": facts["revision"] if facts else None,
        "size": {"stored_bytes": size},
        "config": {
            "data": {CONF_CREATE_EMPTY: CONF_CREATE_EMPTY in entry.data},
            "options_set": {key: bool(entry.options.get(key)) for key in OPTION_KEYS},
        },
        "ai": _ai(hass, entry),
        "climate": _climate(hass, entry),
        "knowledge": (
            {
                "grapes": len(knowledge.grapes),
                "regions": len(knowledge.regions),
                "wineries": len(knowledge.wineries),
                "styles": len(knowledge.styles),
                "local_database_present": local_db,
            }
            if knowledge is not None
            else None
        ),
        "issues": _issues(hass),
        "entities": _entities(hass, entry),
        "recent_errors": (
            {"codes": facts["error_codes"], "total_since_start": facts["error_total"]}
            if facts
            else {"codes": [], "total_since_start": 0}
        ),
        "timings_ms": _timings(facts) if facts else None,
    }
