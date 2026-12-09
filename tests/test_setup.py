"""Setup, unload, removal, repair and the panel (B.4, B.8.1)."""

import hashlib
from pathlib import Path
from typing import Any

import pytest
from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.const import CONF_CREATE_EMPTY, DOMAIN

STATIC_URL = "/wine_inventory/static/wine-inventory-panel.js"
SECTIONS = {"consumption": [], "archive": [], "acquisitions": [], "opened": []}


def envelope(data: Any, version: int = 1, minor: int = 7) -> dict[str, Any]:
    """Wrap data the way a Store file does."""
    return {
        "version": version,
        "minor_version": minor,
        "key": "wine_inventory.data",
        "data": data,
    }


async def set_up(hass: HomeAssistant, data: dict[str, Any]) -> MockConfigEntry:
    """Add an entry and try to set it up."""
    entry = MockConfigEntry(domain=DOMAIN, data=data)
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def start_flow(hass: HomeAssistant) -> dict[str, Any]:
    """Start the user flow."""
    return await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )


def issue(hass: HomeAssistant) -> ir.IssueEntry | None:
    """Return the repair issue, if raised."""
    return ir.async_get(hass).async_get_issue(DOMAIN, "data_unavailable")


async def test_missing_data_stops_the_setup_until_it_is_back(
    hass: HomeAssistant, hass_storage
) -> None:
    """T-19: an existing entry without data never gets an empty stock.

    Once the data is back, the integration starts and the issue goes.
    """
    entry = await set_up(hass, {})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert issue(hass) is not None
    assert "wine_inventory.data" not in hass_storage
    assert hass.states.get("sensor.wine_inventory_bottles") is None
    assert "wine-inventory" not in hass.data.get("frontend_panels", {})

    hass_storage["wine_inventory.data"] = envelope(
        {"revision": 4, "wines": [], **SECTIONS}
    )
    assert await hass.config_entries.async_reload(entry.entry_id)

    assert entry.state is ConfigEntryState.LOADED
    assert issue(hass) is None


@pytest.mark.parametrize(
    "content",
    [
        envelope([]),
        envelope({"wines": []}),
        envelope({"revision": 1, "wines": [{"id": "broken"}]}),
        envelope({"revision": 1, "wines": []}, version=2),
        envelope(
            {"revision": 1, "wines": [], "consumption": [], "archive": []}, minor=6
        ),
    ],
    ids=["list", "no revision", "bad wine", "newer version", "before the baseline"],
)
async def test_unreadable_data_stops_even_a_first_setup(
    hass: HomeAssistant, hass_storage, content
) -> None:
    """T-19: unusable data is reported and left alone, even on a first setup.

    Without the first-setup marker the same holds; test_storage_files.py
    covers that on real files.
    """
    hass_storage["wine_inventory.data"] = dict(content)

    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})

    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert issue(hass) is not None
    assert hass_storage["wine_inventory.data"]["data"] == content["data"]


async def test_first_setup_keeps_existing_data(
    hass: HomeAssistant, hass_storage
) -> None:
    """A leftover first-setup marker never overwrites stored data."""
    hass_storage["wine_inventory.data"] = envelope(
        {"revision": 4, "wines": [], **SECTIONS}
    )

    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})

    assert entry.state is ConfigEntryState.LOADED
    assert hass_storage["wine_inventory.data"]["data"]["revision"] == 4
    assert entry.data == {}


async def test_remove_and_set_up_again(
    hass: HomeAssistant, entry, connect, hass_storage
) -> None:
    """T-20: removal keeps the data; a new setup asks before taking it over."""
    panel = await connect()
    wine_id = await panel.add(quantity=4)

    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert hass_storage["wine_inventory.data"]["data"]["revision"] == 1

    result = await start_flow(hass)
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "takeover"
    assert not hass.config_entries.async_entries(DOMAIN)

    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    await hass.async_block_till_done()

    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {}
    assert (await panel.wine(wine_id))["quantity"] == 4


async def test_unreadable_data_is_offered_for_takeover(
    hass: HomeAssistant, hass_storage
) -> None:
    """Existing data is never treated as a first setup, even if broken."""
    hass_storage["wine_inventory.data"] = envelope([], version=7)

    result = await start_flow(hass)

    assert result["step_id"] == "takeover"


async def test_remove_clears_the_issue(hass: HomeAssistant) -> None:
    """Removing a broken entry removes its repair issue."""
    entry = await set_up(hass, {})

    await hass.config_entries.async_remove(entry.entry_id)

    assert issue(hass) is None


async def test_closed_stock_refuses_changes(hass: HomeAssistant, entry) -> None:
    """A late change cannot overwrite what a newer instance holds."""
    old = entry.runtime_data
    assert await hass.config_entries.async_reload(entry.entry_id)

    with pytest.raises(Exception, match="not loaded"):
        await old.async_create({"name": "late", "quantity": 1})
    assert entry.runtime_data.view()["wines"] == []


def registered_panel(hass: HomeAssistant) -> dict[str, Any]:
    """Return the panel as sent to the browser."""
    return hass.data["frontend_panels"]["wine-inventory"].to_response()


@pytest.mark.parametrize(
    ("language", "title"),
    [("de-CH", "Weinkeller"), ("fr", "Wine cellar")],
)
async def test_panel(
    hass: HomeAssistant, bundle: Path, language: str, title: str
) -> None:
    """The panel follows B.8.1 and carries the hash of the bundle."""
    hass.config.language = language
    digest = hashlib.sha256(bundle.read_bytes()).hexdigest()[:16]

    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})

    panel = registered_panel(hass)
    assert panel["component_name"] == "custom"
    assert panel["url_path"] == "wine-inventory"
    assert panel["title"] == title
    assert panel["icon"] == "mdi:glass-wine"
    assert panel["require_admin"] is False
    custom = panel["config"]["_panel_custom"]
    assert custom["name"] == "wine-inventory-panel"
    assert custom["module_url"] == f"{STATIC_URL}?v={digest}"
    assert custom["embed_iframe"] is False

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert "wine-inventory" not in hass.data["frontend_panels"]


async def test_bundle_is_served_and_a_new_one_gets_a_new_url(
    hass: HomeAssistant, entry, hass_client_no_auth, bundle: Path
) -> None:
    """The static URL delivers the bundle; T-28 in part: new content, new URL."""
    client = await hass_client_no_auth()
    response = await client.get(f"{STATIC_URL}?v=anything")
    assert response.status == 200
    assert await response.text() == bundle.read_text(encoding="utf-8")

    before = registered_panel(hass)["config"]["_panel_custom"]["module_url"]
    bundle.write_text("// next release\n", encoding="utf-8")

    assert await hass.config_entries.async_reload(entry.entry_id)

    after = registered_panel(hass)["config"]["_panel_custom"]["module_url"]
    assert after != before


async def test_missing_bundle_keeps_the_backend_working(
    hass: HomeAssistant, bundle: Path, caplog
) -> None:
    """Without a bundle there is no panel, but the stock is usable."""
    bundle.unlink()

    entry = await set_up(hass, {CONF_CREATE_EMPTY: True})

    assert entry.state is ConfigEntryState.LOADED
    assert "wine-inventory" not in hass.data.get("frontend_panels", {})
    assert "bundle is missing" in caplog.text
