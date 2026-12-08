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
SERVICE_OPEN: Final = "open"
SERVICE_FINISH: Final = "finish"

# How long an opened bottle usually keeps, in whole days (B.8.12): the lower and
# the upper end per wine type and way of keeping it. ``None`` as the lower end
# means "up to". Rules of thumb, never a promise.
OPEN_KEEPING_DAYS: Final[dict[str, dict[str, tuple[int | None, int]]]] = {
    "sparkling": {"standard": (1, 3), "gas": (None, 28)},
    "white": {"standard": (3, 5), "gas": (None, 28)},
    "rose": {"standard": (3, 5), "gas": (None, 28)},
    "red": {"standard": (3, 5), "gas": (None, 28)},
    "orange": {"standard": (3, 5), "gas": (None, 28)},
    "other": {"standard": (3, 5), "gas": (None, 28)},
    "unknown": {"standard": (3, 5), "gas": (None, 28)},
    "dessert": {"standard": (5, 7), "gas": (None, 28)},
    "fortified": {"standard": (7, 28), "gas": (None, 28)},
}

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

# Cellar climate, see docs/specification.md B.8.13. Ranges are stored in °C.
CONF_CLIMATE_TEMPERATURE_ENTITY: Final = "climate_temperature_entity"
CONF_CLIMATE_HUMIDITY_ENTITY: Final = "climate_humidity_entity"
CONF_CLIMATE_TEMPERATURE_MIN: Final = "climate_temperature_min"
CONF_CLIMATE_TEMPERATURE_MAX: Final = "climate_temperature_max"
CONF_CLIMATE_HUMIDITY_MIN: Final = "climate_humidity_min"
CONF_CLIMATE_HUMIDITY_MAX: Final = "climate_humidity_max"
CONF_CLIMATE_DELAY_MINUTES: Final = "climate_delay_minutes"

DEFAULT_CLIMATE_TEMPERATURE_MIN: Final = 10.0
DEFAULT_CLIMATE_TEMPERATURE_MAX: Final = 15.0
DEFAULT_CLIMATE_HUMIDITY_MIN: Final = 50.0
DEFAULT_CLIMATE_HUMIDITY_MAX: Final = 80.0
DEFAULT_CLIMATE_DELAY_MINUTES: Final = 30

# Limits of what can be entered (°C, %, minutes).
CLIMATE_TEMPERATURE_LIMITS: Final = (0.0, 30.0)
CLIMATE_HUMIDITY_LIMITS: Final = (0.0, 100.0)
CLIMATE_DELAY_LIMITS: Final = (0, 240)
# Narrowest range: twice the hysteresis (0.5 K, 2 points), B.8.13.
MIN_TEMPERATURE_RANGE: Final = 1.0
MIN_HUMIDITY_RANGE: Final = 4.0

# Entities and signals of the cellar climate.
CLIMATE_PROBLEM_UNIQUE_ID: Final = f"{DOMAIN}_climate_problem"
CLIMATE_WARNING_UNIQUE_ID: Final = f"{DOMAIN}_climate_warning"
CLIMATE_WARNING_DATA: Final = f"{DOMAIN}_climate_warning"
SIGNAL_CLIMATE_WARNING: Final = f"{DOMAIN}_climate_warning_changed"
SIGNAL_CLIMATE_OPTIONS: Final = f"{DOMAIN}_climate_options_changed"
ISSUE_CLIMATE_ENTITY_MISSING: Final = "climate_entity_missing"
