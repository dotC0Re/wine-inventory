"""The sensor for the bottles consumed this year (B.8.8, H3)."""

from typing import Any

from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from .conftest import set_up_first_entry
from .test_action_and_sensors import add

CONSUMED = "sensor.wine_inventory_consumed_this_year"


def read(hass: HomeAssistant) -> tuple[str, dict[str, Any]]:
    """Return the state and the numeric attributes."""
    state = hass.states.get(CONSUMED)
    attributes = {k: state.attributes[k] for k in ("drunk", "gifted", "other")}
    return state.state, attributes


async def test_value_and_attributes(hass: HomeAssistant, freezer) -> None:
    """All reasons add up; a withdrawal and a deleted entry update the sensor."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-01T10:00:00+00:00")
    entry = await set_up_first_entry(hass)
    inventory = entry.runtime_data
    wine_id = await add(entry, quantity=20)
    await hass.async_block_till_done()

    state = hass.states.get(CONSUMED)
    assert state.attributes["icon"] == "mdi:glass-fragile"
    assert read(hass) == ("0", {"drunk": 0, "gifted": 0, "other": 0})

    await inventory.async_adjust(-2, wine_id=wine_id)
    await inventory.async_adjust(-3, wine_id=wine_id, reason="gifted")
    await inventory.async_adjust(-1, wine_id=wine_id, reason="other")
    await hass.async_block_till_done()
    assert read(hass) == ("6", {"drunk": 2, "gifted": 3, "other": 1})

    await inventory.async_adjust(-4, wine_id=wine_id)
    await hass.async_block_till_done()
    assert read(hass) == ("10", {"drunk": 6, "gifted": 3, "other": 1})

    logged = inventory.consumption()
    gifted = next(e for e in logged["entries"] if e["reason"] == "gifted")
    await inventory.async_consumption_delete(
        logged["revision"], gifted["id"], user_id="u"
    )
    await hass.async_block_till_done()
    assert read(hass) == ("7", {"drunk": 6, "gifted": 0, "other": 1})


async def test_year_boundary_in_local_time(hass: HomeAssistant, freezer) -> None:
    """23:30 UTC on 31 December is already the next year in Berlin."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-12-31T22:30:00+00:00")  # 23:30 local, 2026
    entry = await set_up_first_entry(hass)
    inventory = entry.runtime_data
    wine_id = await add(entry, quantity=10)
    await inventory.async_adjust(-1, wine_id=wine_id)
    freezer.move_to("2026-12-31T23:30:00+00:00")  # 00:30 local, 2027
    await inventory.async_adjust(-2, wine_id=wine_id)
    await hass.async_block_till_done()
    assert read(hass)[0] == "2"


async def test_archived_wines_count(hass: HomeAssistant, freezer) -> None:
    """Entries of wines that left the catalog still count."""
    freezer.move_to("2026-06-01T10:00:00+00:00")
    entry = await set_up_first_entry(hass)
    inventory = entry.runtime_data
    wine_id = await add(entry, quantity=5)
    await inventory.async_adjust(-5, wine_id=wine_id)
    result = await inventory.async_delete(
        inventory.view()["revision"], wine_id, with_history=False
    )
    assert result["archived"] is True
    await hass.async_block_till_done()
    assert inventory.view()["wines"] == []
    assert read(hass)[0] == "5"


async def test_new_year_resets_by_daily_update(hass: HomeAssistant, freezer) -> None:
    """After midnight the old year drops out without any change to the stock."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-12-31T22:00:00+00:00")  # 23:00 local
    entry = await set_up_first_entry(hass)
    wine_id = await add(entry, quantity=5)
    await entry.runtime_data.async_adjust(-3, wine_id=wine_id)
    await hass.async_block_till_done()
    assert read(hass) == ("3", {"drunk": 3, "gifted": 0, "other": 0})

    freezer.move_to("2026-12-31T23:00:02+00:00")  # 00:00:02 local, 2027
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert read(hass) == ("0", {"drunk": 0, "gifted": 0, "other": 0})
