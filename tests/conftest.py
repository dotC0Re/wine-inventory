"""Shared fixtures."""

from collections.abc import Awaitable, Callable
from pathlib import Path
from typing import Any

import pytest
from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, UrlManager
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory.const import CONF_CREATE_EMPTY, DOMAIN


@pytest.fixture(autouse=True)
def home_assistant_test(request: pytest.FixtureRequest) -> None:
    """Prepare every test that runs Home Assistant.

    Only those tests load custom_components/, the stand-in bundles and the
    empty knowledge: a pure domain test then starts no Home Assistant.
    """
    if "hass" not in request.fixturenames:
        return
    for name in (
        "enable_custom_integrations",
        "stub_frontend",
        "bundle",
        "card_bundle",
        "no_repository_knowledge",
    ):
        request.getfixturevalue(name)


@pytest.fixture
def stub_frontend(hass: HomeAssistant) -> None:
    """Treat the frontend as loaded.

    Its web assets are not installed for tests. Registering a panel only needs
    the in-memory panel list, which works without setting up the component;
    the card needs the list of extra modules.
    """
    hass.config.components.add("frontend")
    hass.data[DATA_EXTRA_MODULE_URL] = UrlManager(lambda *_: None, [])


@pytest.fixture
def bundle(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Stand in for the panel bundle, which is built separately."""
    path = tmp_path / "wine-inventory-panel.js"
    path.write_text("// test bundle\n", encoding="utf-8")
    monkeypatch.setattr("custom_components.wine_inventory.BUNDLE_PATH", path)
    return path


@pytest.fixture
def card_bundle(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Stand in for the card bundle, which is built separately."""
    path = tmp_path / "wine-inventory-card.js"
    path.write_text("// test card\n", encoding="utf-8")
    monkeypatch.setattr("custom_components.wine_inventory.CARD_BUNDLE_PATH", path)
    return path


@pytest.fixture
def no_repository_knowledge(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Load no repository knowledge, so that tests do not depend on its data."""
    path = tmp_path / "empty-knowledge"
    path.mkdir()
    monkeypatch.setattr("custom_components.wine_inventory.KNOWLEDGE_DIR", path)
    return path


async def set_up_first_entry(hass: HomeAssistant) -> MockConfigEntry:
    """Set up the integration as on its first setup."""
    config_entry = MockConfigEntry(
        domain=DOMAIN, title="Wine Inventory", data={CONF_CREATE_EMPTY: True}
    )
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    return config_entry


@pytest.fixture
async def entry(hass: HomeAssistant) -> MockConfigEntry:
    """Return a freshly set up integration."""
    return await set_up_first_entry(hass)


class Panel:
    """A WebSocket connection that talks like the panel."""

    def __init__(self, websocket: Any) -> None:
        """Wrap an authenticated test client."""
        self.websocket = websocket

    async def send(self, command: str, **payload: Any) -> dict[str, Any]:
        """Send a command and return the raw response."""
        await self.websocket.send_json_auto_id(
            {"type": f"wine_inventory/{command}", **payload}
        )
        return await self.websocket.receive_json()

    async def ok(self, command: str, **payload: Any) -> Any:
        """Expect success and return the result."""
        response = await self.send(command, **payload)
        assert response["success"], response
        return response["result"]

    async def error(self, code: str, command: str, **payload: Any) -> str:
        """Expect this error code and return the message."""
        response = await self.send(command, **payload)
        assert not response["success"], response
        assert response["error"]["code"] == code, response
        return response["error"]["message"]

    async def error_response(
        self, code: str, command: str, **payload: Any
    ) -> dict[str, Any]:
        """Expect this error code and return the whole error object."""
        response = await self.send(command, **payload)
        assert not response["success"], response
        assert response["error"]["code"] == code, response
        return response["error"]

    async def add(self, **wine: Any) -> str:
        """Create a wine and return its ID."""
        result = await self.ok(
            "create", wine={"name": "Test Red", "quantity": 1, **wine}
        )
        return result["wine_id"]

    async def wine(self, wine_id: str) -> dict[str, Any]:
        """Return one wine from the list."""
        listed = await self.ok("list")
        return next(wine for wine in listed["wines"] if wine["id"] == wine_id)

    async def revision(self) -> int:
        """Return the current revision."""
        return (await self.ok("list"))["revision"]


@pytest.fixture
def connect(hass: HomeAssistant, hass_ws_client) -> Callable[..., Awaitable[Panel]]:
    """Open a panel connection, by default as an administrator."""

    async def open_panel(access_token: str | None = None) -> Panel:
        if access_token is None:
            return Panel(await hass_ws_client(hass))
        return Panel(await hass_ws_client(hass, access_token))

    return open_panel
