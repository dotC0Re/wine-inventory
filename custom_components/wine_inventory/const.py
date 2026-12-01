"""Constants for Wine Inventory."""

from typing import Final

DOMAIN: Final = "wine_inventory"
NAME: Final = "Wine Inventory"

# Dispatcher signal sent with the new revision after every change.
SIGNAL_CHANGED: Final = f"{DOMAIN}_changed"

# Marks a first setup: only then may an empty stock be created.
CONF_CREATE_EMPTY: Final = "create_empty"

ISSUE_DATA_UNAVAILABLE: Final = "data_unavailable"

SERVICE_ADJUST: Final = "adjust"
SERVICE_LIST: Final = "list"

# Panel contract, see docs/spezifikation.md B.8.1.
PANEL_URL_PATH: Final = "wine-inventory"
PANEL_COMPONENT: Final = "wine-inventory-panel"
PANEL_ICON: Final = "mdi:glass-wine"
PANEL_TITLE_DE: Final = "Weinkeller"
PANEL_TITLE_EN: Final = "Wine cellar"
STATIC_URL: Final = f"/{DOMAIN}/static/{PANEL_COMPONENT}.js"
