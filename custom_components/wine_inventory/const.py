"""Constants for Wine Inventory."""

from typing import Final

DOMAIN: Final = "wine_inventory"
NAME: Final = "Wine Inventory"

# Dispatcher signal sent with the new revision after every change.
SIGNAL_CHANGED: Final = f"{DOMAIN}_changed"

# Marks a first setup: only then may an empty stock be created.
CONF_CREATE_EMPTY: Final = "create_empty"

ISSUE_DATA_UNAVAILABLE: Final = "data_unavailable"
ISSUE_LOG_NEARLY_FULL: Final = "consumption_log_nearly_full"
ISSUE_ACQUISITION_LOG_NEARLY_FULL: Final = "acquisition_log_nearly_full"

SERVICE_ADJUST: Final = "adjust"
SERVICE_LIST: Final = "list"

# Panel contract, see docs/specification.md B.8.1.
PANEL_URL_PATH: Final = "wine-inventory"
PANEL_COMPONENT: Final = "wine-inventory-panel"
PANEL_ICON: Final = "mdi:glass-wine"
PANEL_TITLE_DE: Final = "Weinkeller"
PANEL_TITLE_EN: Final = "Wine cellar"
STATIC_URL: Final = f"/{DOMAIN}/static/{PANEL_COMPONENT}.js"

# Dashboard card, see docs/specification.md B.8.4.
CARD_COMPONENT: Final = "wine-inventory-card"
CARD_STATIC_URL: Final = f"/{DOMAIN}/static/{CARD_COMPONENT}.js"

# Options for stage 2, see docs/specification.md B.8.3.
CONF_AI_ENTITY: Final = "ai_entity"
CONF_AI_FALLBACK_ENTITY: Final = "ai_fallback_entity"
