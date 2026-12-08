"""Diagnostics download (B.8.13, stage D1)."""

import json
from pathlib import Path
from typing import Any

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory import diagnostics as diag
from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.diagnostics import (
    async_get_config_entry_diagnostics,
)
from custom_components.wine_inventory.inventory import (
    ACQUISITION_FIELDS,
    CONSUMPTION_FIELDS,
    EXPORT_FORMAT_VERSION,
    OPENED_FIELDS,
    STORED_FIELDS,
    Inventory,
    InventoryError,
)
from custom_components.wine_inventory.storage import STORAGE_MINOR_VERSION

from .conftest import set_up_first_entry
from .test_action_and_sensors import add as add_wine

REDACTED = "**REDACTED**"
SENTINEL = "SENTINEL"

# Every stored field is decided here. A new field fails the first test until it
# is put in one of the two sets, so it is private until someone looks at it.
DIAGNOSTIC = {
    # Only as a number or a yes or no, never as a value.
    "quantity",
    "reserved",
    "location",
    "value_cents",
    "drink_from",
    "drink_until",
    "tags",
    "count",
}
PRIVATE = {
    "id",
    "name",
    "producer",
    "vintage",
    "vintage_kind",
    "wine_type",
    "bottle_size_ml",
    "maturity_source",
    "region",
    "grape",
    "note",
    "reserved_note",
    "added_at",
    "updated_at",
    "wine_id",
    "at",
    "reason",
    "rating",
    "user_id",
    "source_type",
    "source",
    "price_cents",
    "stock_neutral",
    "opened_at",
    "preservation",
}

# The shape of the output without climate options. Values are not part of it.
KEY_TREE = {
    "integration": {
        "version",
        "home_assistant_version",
        "loaded",
        "store_version",
        "store_minor_version_expected",
        "store_minor_version_found",
        "export_format",
    },
    "counts": {
        "wines",
        "wines_with_stock",
        "bottles",
        "archived_wines",
        "consumption_entries",
        "acquisition_entries",
        "opened_bottles",
        "reserved_wines",
        "wines_with_location",
        "distinct_locations",
        "wines_with_value",
        "wines_with_drinking_window",
        "wines_with_tags",
    },
    "limits": {
        "wines",
        "consumption_entries",
        "acquisition_entries",
        "opened_bottles",
    },
    "size": {"stored_bytes"},
    "config": {"data", "options_set"},
    "ai": {"primary", "fallback"},
    "climate": {
        "configured",
        "humidity_configured",
        "temperature_min",
        "temperature_max",
        "humidity_min",
        "humidity_max",
        "delay_minutes",
        "problem",
        "warning",
        "reason",
        "temperature_sensor",
        "humidity_sensor",
    },
    "knowledge": {
        "grapes",
        "regions",
        "wineries",
        "styles",
        "local_database_present",
    },
    "recent_errors": {"codes", "total_since_start"},
    "timings_ms": {
        "storage_load",
        "knowledge_load",
        "saves_measured",
        "save_median",
        "save_max",
    },
}
TOP_LEVEL = {*KEY_TREE, "revision", "issues", "entities"}


async def diagnostics(hass: HomeAssistant, entry: MockConfigEntry) -> dict[str, Any]:
    """Return the diagnostics, as the download writes them."""
    result = await async_get_config_entry_diagnostics(hass, entry)
    return json.loads(json.dumps(result))


def leaves(value: Any) -> list[Any]:
    """Return every leaf of a nested structure."""
    if isinstance(value, dict):
        return [leaf for item in value.values() for leaf in leaves(item)]
    if isinstance(value, list):
        return [leaf for item in value for leaf in leaves(item)]
    return [value]


def keys_of(value: Any) -> list[str]:
    """Return every key of a nested structure."""
    if isinstance(value, dict):
        return [*value, *(key for item in value.values() for key in keys_of(item))]
    if isinstance(value, list):
        return [key for item in value for key in keys_of(item)]
    return []


def strings_of(value: Any) -> list[str]:
    """Return every string leaf of a nested structure."""
    return [leaf for leaf in leaves(value) if isinstance(leaf, str)]


# --- Classification ----------------------------------------------------------------


def test_every_stored_field_is_classified() -> None:
    """A new field must be decided before it can reach a bug report."""
    names = {
        *STORED_FIELDS,
        *CONSUMPTION_FIELDS,
        *ACQUISITION_FIELDS,
        *OPENED_FIELDS,
    }

    assert names <= DIAGNOSTIC | PRIVATE
    assert not DIAGNOSTIC & PRIVATE


# --- Shape --------------------------------------------------------------------------


async def test_the_shape_is_fixed(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    await add_wine(entry, name=f"{SENTINEL} wine")

    data = await diagnostics(hass, entry)

    assert set(data) == TOP_LEVEL
    for group, names in KEY_TREE.items():
        assert set(data[group]) == names, group
    assert set(data["config"]["options_set"]) == set(diag.OPTION_KEYS)
    assert set(data["ai"]["primary"]) == {
        "configured",
        "platform",
        "state",
        "supports_photo",
    }
    for leaf in leaves(data):
        assert leaf is None or isinstance(leaf, (bool, int, float, str)), leaf


async def test_the_content_is_numbers_and_fixed_words(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)

    data = await diagnostics(hass, entry)

    assert data["integration"]["loaded"] is True
    assert data["integration"]["export_format"] == EXPORT_FORMAT_VERSION
    assert data["integration"]["store_minor_version_expected"] == STORAGE_MINOR_VERSION
    assert data["integration"]["version"].count(".") == 2
    assert data["config"]["data"] == {"create_empty": False}
    assert set(data["config"]["options_set"].values()) == {False}
    assert data["knowledge"] == {
        "grapes": 0,
        "regions": 0,
        "wineries": 0,
        "styles": 0,
        "local_database_present": False,
    }
    assert data["issues"] == []
    assert data["recent_errors"] == {"codes": [], "total_since_start": 0}
    assert data["limits"]["wines"] == 1000


# --- Counts -------------------------------------------------------------------------


def test_the_counts_are_numbers_only() -> None:
    stock = Inventory()
    assert set(stock.diagnostic_counts().values()) == {0}


async def test_the_counts_follow_the_stock(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    inventory = entry.runtime_data
    one = await add_wine(
        entry,
        name="One",
        quantity=3,
        location="Cellar",
        value_cents=1500,
        drink_from=2024,
        drink_until=2030,
        tags=["a"],
    )
    await inventory.async_save(
        inventory.view()["revision"], one, {"reserved": 1, "reserved_note": "x"}
    )
    two = await add_wine(entry, name="Two", quantity=2, location="Cellar")
    await add_wine(
        entry,
        name="Three",
        quantity=1,
        location="Attic",
        drink_from=2025,
        drink_until=2031,
    )
    gone = await add_wine(entry, name="Gone", quantity=1)
    await inventory.async_adjust(-1, wine_id=two)
    await inventory.async_adjust(-1, wine_id=gone)
    await inventory.async_delete(inventory.view()["revision"], gone)
    await inventory.async_open(wine_id=two, withdraw=False)

    data = await diagnostics(hass, entry)

    counts = data["counts"]
    assert counts["wines"] == 3
    assert counts["wines_with_stock"] == 3
    assert counts["bottles"] == 5
    assert counts["wines_with_location"] == 3
    assert counts["distinct_locations"] == 2
    assert counts["wines_with_value"] == 1
    assert counts["wines_with_drinking_window"] == 2
    assert counts["wines_with_tags"] == 1
    assert counts["reserved_wines"] == 1
    assert counts["opened_bottles"] == 1
    assert counts["consumption_entries"] == 2
    assert counts["acquisition_entries"] >= 4
    assert data["revision"] == inventory.view()["revision"]


async def test_a_full_log_stays_small(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    entry.runtime_data._stock = Inventory(
        revision=1, consumption=[{}] * 20_000, acquisitions=[{}] * 10_000
    )

    data = await diagnostics(hass, entry)

    assert data["counts"]["consumption_entries"] == 20_000
    assert len(json.dumps(data)) < 10 * 1024


# --- Privacy ------------------------------------------------------------------------


async def test_nothing_private_appears(hass: HomeAssistant) -> None:
    """Fill every private field with a sentinel and look for it everywhere."""
    entry = await set_up_first_entry(hass)
    registry = er.async_get(hass)
    ai_primary = registry.async_get_or_create(
        "ai_task",
        "ollama",
        f"{SENTINEL}_unique_primary",
        suggested_object_id=f"{SENTINEL.lower()}_primary",
    )
    hass.states.async_set(ai_primary.entity_id, "unknown", {"supported_features": 2})
    hass.config_entries.async_update_entry(
        entry,
        options={
            "ai_entity": ai_primary.entity_id,
            "ai_fallback_entity": f"ai_task.{SENTINEL.lower()}_fallback",
            "climate_temperature_entity": f"sensor.{SENTINEL.lower()}_temperature",
            "climate_humidity_entity": f"sensor.{SENTINEL.lower()}_humidity",
        },
    )
    await hass.async_block_till_done()
    entry = hass.config_entries.async_get_entry(entry.entry_id)
    inventory = entry.runtime_data

    created = await inventory.async_create(
        {
            "name": f"{SENTINEL} name",
            "producer": f"{SENTINEL} producer",
            "vintage": 2015,
            "wine_type": "red",
            "quantity": 6,
            "value_cents": 9876543,
            "region": f"{SENTINEL} region",
            "grape": f"{SENTINEL} grape",
            "note": f"{SENTINEL} note",
            "location": f"{SENTINEL} place",
            "tags": [f"{SENTINEL} tag"],
        },
        booked_by=f"{SENTINEL}_user_create",
    )
    wine_id = created["wine_id"]
    await inventory.async_save(
        inventory.view()["revision"],
        wine_id,
        {"reserved": 1, "reserved_note": f"{SENTINEL} reserved note"},
    )
    await inventory.async_adjust(
        -1,
        wine_id=wine_id,
        reason="gifted",
        note=f"{SENTINEL} consumption note",
        user_id=f"{SENTINEL}_user_take",
        booked_by=f"{SENTINEL}_user_booked",
    )
    await inventory.async_adjust(
        2,
        wine_id=wine_id,
        source_type="bought",
        source=f"{SENTINEL} shop",
        price_cents=9876543,
        origin_note=f"{SENTINEL} acquisition note",
        booked_by=f"{SENTINEL}_user_buy",
    )
    await inventory.async_open(
        wine_id=wine_id,
        withdraw=False,
        note=f"{SENTINEL} opened note",
        user_id=f"{SENTINEL}_user_open",
    )
    with pytest.raises(InventoryError):
        await inventory.async_adjust(-1, name=f"{SENTINEL} typed name")
    ir.async_create_issue(
        hass,
        DOMAIN,
        "consumption_log_nearly_full",
        is_fixable=False,
        severity=ir.IssueSeverity.WARNING,
        translation_key="consumption_log_nearly_full",
        translation_placeholders={"count": f"{SENTINEL} 1", "maximum": "2"},
    )

    data = await diagnostics(hass, entry)
    text = json.dumps(data)

    assert SENTINEL.lower() not in text.lower()
    assert "9876543" not in text
    # Every text of the stored state, IDs and times included.
    stored = inventory._stock.as_dict()
    for value in strings_of(stored):
        if len(value) > 6:
            assert value not in text, value
    assert "consumption_log_nearly_full" in data["issues"]
    # The facts a report needs survive.
    assert data["ai"]["primary"]["configured"] is True
    assert data["ai"]["primary"]["platform"] == "ollama"
    assert data["ai"]["primary"]["supports_photo"] is True
    assert data["ai"]["fallback"]["state"] == "missing"
    assert data["recent_errors"]["codes"] == ["not_found"]


# --- Entities -----------------------------------------------------------------------


async def test_entity_ids_are_redacted(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    registry = er.async_get(hass)
    hidden = registry.async_get_or_create(
        "sensor",
        DOMAIN,
        "diagnostic_sentinel",
        config_entry=entry,
        entity_category=EntityCategory.DIAGNOSTIC,
        disabled_by=er.RegistryEntryDisabler.USER,
        hidden_by=er.RegistryEntryHider.USER,
        original_name="Sentinel entity name",
    )
    registry.async_update_entity(hidden.entity_id, name="Sentinel renamed")

    data = await diagnostics(hass, entry)
    text = json.dumps(data)

    assert len(data["entities"]) >= 9
    for item in data["entities"]:
        assert item["entity_id"] == REDACTED
        assert item["unique_id"] == REDACTED
        assert item["platform"] == DOMAIN
    assert "sensor.wine_inventory" not in text
    assert "sentinel" not in text.lower()
    extra = next(i for i in data["entities"] if i["entity_category"] == "diagnostic")
    assert extra["disabled_by"] == "user"
    assert extra["hidden_by"] == "user"


# --- Errors and timings -------------------------------------------------------------


async def test_the_error_buffer_keeps_ten_codes_and_no_text(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    inventory = entry.runtime_data
    for number in range(12):
        with pytest.raises(InventoryError):
            await inventory.async_adjust(-1, name=f"{SENTINEL} {number}")

    data = await diagnostics(hass, entry)

    assert data["recent_errors"]["codes"] == ["not_found"] * 10
    assert data["recent_errors"]["total_since_start"] == 12
    assert SENTINEL not in json.dumps(data)


async def test_an_unexpected_error_is_kept_as_its_class_name(
    hass: HomeAssistant, monkeypatch: pytest.MonkeyPatch
) -> None:
    entry = await set_up_first_entry(hass)

    async def broken(*args: Any, **kwargs: Any) -> None:
        raise RuntimeError(f"{SENTINEL} secret text")

    monkeypatch.setattr(entry.runtime_data._storage, "async_save", broken)
    with pytest.raises(RuntimeError):
        await add_wine(entry)

    data = await diagnostics(hass, entry)

    assert data["recent_errors"]["codes"] == ["RuntimeError"]
    assert SENTINEL not in json.dumps(data)


async def test_the_timings_are_measured(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)
    before = await diagnostics(hass, entry)
    assert before["timings_ms"]["saves_measured"] == 0
    assert before["timings_ms"]["save_median"] is None
    assert before["timings_ms"]["save_max"] is None
    assert before["timings_ms"]["storage_load"] >= 0

    for number in range(25):
        await add_wine(entry, name=f"Wine {number}")
    data = await diagnostics(hass, entry)

    timings = data["timings_ms"]
    assert timings["saves_measured"] == 20
    assert timings["save_median"] >= 0
    assert timings["save_max"] >= timings["save_median"]
    assert timings["knowledge_load"] >= 0


# --- Issues -------------------------------------------------------------------------


async def test_only_the_issue_ids_of_this_integration_are_listed(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    for domain, issue in ((DOMAIN, "acquisition_log_nearly_full"), ("other", "x")):
        ir.async_create_issue(
            hass,
            domain,
            issue,
            is_fixable=False,
            severity=ir.IssueSeverity.WARNING,
            translation_key=issue,
            translation_placeholders={"count": "1", "maximum": "2"},
        )

    data = await diagnostics(hass, entry)

    assert data["issues"] == ["acquisition_log_nearly_full"]


# --- Stored file --------------------------------------------------------------------


async def test_the_stored_file_is_measured(hass: HomeAssistant, tmp_path: Path) -> None:
    entry = await set_up_first_entry(hass)
    hass.config.config_dir = str(tmp_path)
    path = tmp_path / ".storage" / "wine_inventory.data"
    path.parent.mkdir()

    assert (await diagnostics(hass, entry))["size"] == {"stored_bytes": None}
    assert (await diagnostics(hass, entry))["integration"][
        "store_minor_version_found"
    ] is None

    path.write_text(json.dumps({"version": 1, "minor_version": 3, "data": {}}))
    data = await diagnostics(hass, entry)
    assert data["size"]["stored_bytes"] == path.stat().st_size
    assert data["integration"]["store_minor_version_found"] == 3

    for broken in ("not json", "[]", '{"minor_version": "7"}'):
        path.write_text(broken)
        data = await diagnostics(hass, entry)
        assert data["integration"]["store_minor_version_found"] is None


# --- AI entities --------------------------------------------------------------------


async def test_ai_entities_show_platform_state_and_photo_support(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    registry = er.async_get(hass)
    cloud = registry.async_get_or_create("ai_task", "openai", "cloud")
    local = registry.async_get_or_create("ai_task", "ollama", "local")
    hass.states.async_set(cloud.entity_id, "unknown", {"supported_features": 2})
    hass.states.async_set(local.entity_id, "unavailable")
    hass.config_entries.async_update_entry(
        entry,
        options={"ai_entity": cloud.entity_id, "ai_fallback_entity": local.entity_id},
    )

    data = await diagnostics(hass, entry)

    assert data["ai"] == {
        "primary": {
            "configured": True,
            "platform": "openai",
            "state": "available",
            "supports_photo": True,
        },
        "fallback": {
            "configured": True,
            "platform": "ollama",
            "state": "unavailable",
            "supports_photo": False,
        },
    }
    assert data["config"]["options_set"]["ai_entity"] is True
    assert cloud.entity_id not in json.dumps(data)


async def test_no_ai_entity_means_nothing_configured(hass: HomeAssistant) -> None:
    entry = await set_up_first_entry(hass)

    data = await diagnostics(hass, entry)

    for name in ("primary", "fallback"):
        assert data["ai"][name] == {
            "configured": False,
            "platform": None,
            "state": "missing",
            "supports_photo": False,
        }


# --- Climate ------------------------------------------------------------------------


async def test_without_climate_options_the_block_is_empty(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)

    data = await diagnostics(hass, entry)

    assert data["climate"] == {
        "configured": False,
        "humidity_configured": False,
        "temperature_min": None,
        "temperature_max": None,
        "humidity_min": None,
        "humidity_max": None,
        "delay_minutes": None,
        "problem": "missing",
        "warning": "missing",
        "reason": None,
        "temperature_sensor": None,
        "humidity_sensor": None,
    }


async def test_the_climate_is_reported_without_entity_ids(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    hass.states.async_set("sensor.cellar_t", "17.5", {"unit_of_measurement": "°C"})
    hass.states.async_set(
        "sensor.cellar_h", "unavailable", {"unit_of_measurement": "%"}
    )
    # Configuring the climate reloads the entry and adds the real problem
    # sensor and warning switch; with no delay, 17.5 °C is a problem at once.
    hass.config_entries.async_update_entry(
        entry,
        options={
            "climate_temperature_entity": "sensor.cellar_t",
            "climate_humidity_entity": "sensor.cellar_h",
            "climate_temperature_min": 11.5,
            "climate_temperature_max": 15.0,
            "climate_delay_minutes": 0,
        },
    )
    await hass.async_block_till_done()
    entry = hass.config_entries.async_get_entry(entry.entry_id)

    data = await diagnostics(hass, entry)

    assert data["climate"] == {
        "configured": True,
        "humidity_configured": True,
        "temperature_min": 11.5,
        "temperature_max": 15.0,
        "humidity_min": 50.0,
        "humidity_max": 80.0,
        "delay_minutes": 0,
        "problem": "on",
        "warning": "on",
        "reason": "temperature_high",
        "temperature_sensor": {"state_kind": "numeric", "unit": "°C"},
        "humidity_sensor": {"state_kind": "unavailable", "unit": "%"},
    }
    text = json.dumps(data)
    assert "sensor.cellar" not in text
    assert "cellar_t" not in text
    assert data["config"]["options_set"]["climate_temperature_entity"] is True


@pytest.mark.parametrize(
    ("state", "unit", "kind", "reported_unit"),
    [
        ("unknown", None, "unknown", None),
        ("warm", "mood", "unknown", "other"),
        ("3", "K", "numeric", "K"),
    ],
)
async def test_sensor_states_are_reduced_to_words(
    hass: HomeAssistant, state: str, unit: str | None, kind: str, reported_unit: Any
) -> None:
    entry = await set_up_first_entry(hass)
    attributes = {"unit_of_measurement": unit} if unit else {}
    hass.states.async_set("sensor.cellar_t", state, attributes)
    hass.config_entries.async_update_entry(
        entry, options={"climate_temperature_entity": "sensor.cellar_t"}
    )
    await hass.async_block_till_done()
    entry = hass.config_entries.async_get_entry(entry.entry_id)

    data = await diagnostics(hass, entry)

    assert data["climate"]["temperature_sensor"] == {
        "state_kind": kind,
        "unit": reported_unit,
    }
    assert data["climate"]["humidity_sensor"] is None


async def test_a_missing_sensor_is_no_problem_before_an_hour(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    hass.config_entries.async_update_entry(
        entry, options={"climate_temperature_entity": "sensor.gone"}
    )
    await hass.async_block_till_done()
    entry = hass.config_entries.async_get_entry(entry.entry_id)

    climate = (await diagnostics(hass, entry))["climate"]

    assert climate["temperature_sensor"] == {"state_kind": "missing", "unit": None}
    assert climate["problem"] == "off"
    assert climate["warning"] == "on"
    assert climate["reason"] is None


async def test_the_climate_entities_are_found_after_a_rename(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    hass.states.async_set("sensor.cellar_t", "12.5", {"unit_of_measurement": "°C"})
    hass.config_entries.async_update_entry(
        entry, options={"climate_temperature_entity": "sensor.cellar_t"}
    )
    await hass.async_block_till_done()
    registry = er.async_get(hass)
    registry.async_update_entity(
        "switch.wine_inventory_climate_warning",
        new_entity_id="switch.cellar_warning",
    )
    await hass.async_block_till_done()
    await hass.services.async_call(
        "switch", "turn_off", {"entity_id": "switch.cellar_warning"}, blocking=True
    )
    entry = hass.config_entries.async_get_entry(entry.entry_id)

    climate = (await diagnostics(hass, entry))["climate"]

    assert climate["warning"] == "off"
    assert climate["problem"] == "off"


# --- Unloaded entry -----------------------------------------------------------------


async def test_an_unloaded_entry_still_reports_what_it_can(
    hass: HomeAssistant,
) -> None:
    entry = await set_up_first_entry(hass)
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.NOT_LOADED

    data = await diagnostics(hass, entry)

    assert data["integration"]["loaded"] is False
    assert data["counts"] is None
    assert data["revision"] is None
    assert data["knowledge"] is None
    assert data["timings_ms"] is None
    assert data["recent_errors"] == {"codes": [], "total_since_start": 0}
    assert data["integration"]["export_format"] == EXPORT_FORMAT_VERSION


async def test_the_local_database_is_reported_only_when_the_file_exists(
    hass: HomeAssistant, tmp_path: Path
) -> None:
    entry = await set_up_first_entry(hass)
    database = tmp_path / "wines.sqlite"
    entry.runtime_data.knowledge.local_db = database

    assert (await diagnostics(hass, entry))["knowledge"]["local_database_present"] is (
        False
    )
    database.write_bytes(b"")
    assert (await diagnostics(hass, entry))["knowledge"]["local_database_present"] is (
        True
    )
