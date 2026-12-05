"""The dashboard card is served and loaded while the entry is set up (B.8.4)."""

import hashlib
from pathlib import Path

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.const import CONF_CREATE_EMPTY, DOMAIN

CARD_URL = "/wine_inventory/static/wine-inventory-card.js"


def card_urls(hass: HomeAssistant) -> set[str]:
    """Return the card's URLs among the extra frontend modules."""
    return {
        url
        for url in hass.data[DATA_EXTRA_MODULE_URL].urls
        if url.startswith(f"{CARD_URL}?")
    }


async def test_card_is_loaded_while_set_up(
    hass: HomeAssistant, entry: MockConfigEntry, card_bundle: Path
) -> None:
    """The card URL carries the hash and goes away on unload."""
    digest = hashlib.sha256(card_bundle.read_bytes()).hexdigest()[:16]

    assert card_urls(hass) == {f"{CARD_URL}?v={digest}"}

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert card_urls(hass) == set()


async def test_new_card_bundle_replaces_the_url(
    hass: HomeAssistant, entry: MockConfigEntry, card_bundle: Path
) -> None:
    """After a reload only the URL of the new content is loaded."""
    before = card_urls(hass)
    card_bundle.write_text("// next release\n", encoding="utf-8")

    assert await hass.config_entries.async_reload(entry.entry_id)

    after = card_urls(hass)
    assert len(after) == 1
    assert after != before


async def test_card_bundle_is_served(
    hass: HomeAssistant, entry: MockConfigEntry, hass_client_no_auth, card_bundle: Path
) -> None:
    """The static URL delivers the card bundle."""
    client = await hass_client_no_auth()

    response = await client.get(f"{CARD_URL}?v=anything")

    assert response.status == 200
    assert await response.text() == card_bundle.read_text(encoding="utf-8")


async def test_missing_card_bundle_keeps_the_rest_working(
    hass: HomeAssistant, card_bundle: Path, caplog
) -> None:
    """Without a card bundle the panel and the stock still work."""
    card_bundle.unlink()
    entry = MockConfigEntry(domain=DOMAIN, data={CONF_CREATE_EMPTY: True})
    entry.add_to_hass(hass)

    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()

    assert entry.state is ConfigEntryState.LOADED
    assert card_urls(hass) == set()
    assert "wine-inventory" in hass.data["frontend_panels"]
    assert "Card not registered" in caplog.text

    assert await hass.config_entries.async_unload(entry.entry_id)
