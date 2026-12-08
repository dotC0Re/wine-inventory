"""The old import path ``inventory`` still offers every public name.

The domain moved into ``model``, ``errors``, ``validation``, ``drinking``,
``history``, ``backup`` and ``undo``; ``inventory`` re-exports what it had.
"""

import pytest

from custom_components.wine_inventory import inventory

PUBLIC_NAMES = (
    "ACQUISITION_FIELDS",
    "ACQUISITION_TYPES",
    "ACQUISITION_WARN",
    "ANY_LOCATION",
    "ANY_VINTAGE",
    "AcquisitionEntry",
    "CONSUMPTION_FIELDS",
    "CONSUMPTION_REASONS",
    "CONSUMPTION_WARN",
    "CSV_TEXTS",
    "ConsumptionEntry",
    "DEFAULT_BOTTLE_ML",
    "DEFAULT_HISTORY_LIMIT",
    "EDITABLE_FIELDS",
    "EVENT_KINDS",
    "EVENT_LINES_MAX",
    "EXPORT_FORMAT_VERSION",
    "FORMAT_1_FIELDS",
    "FORMAT_4_ENTRY_FIELDS",
    "FORMAT_4_FIELDS",
    "FORMAT_6_FIELDS",
    "HISTORY_DIRECTIONS",
    "HISTORY_WINE_FIELDS",
    "IMPORT_FIELDS",
    "ImportUndoEntry",
    "Inventory",
    "InventoryError",
    "JOINERS",
    "KEEP",
    "MATURITY_SOURCES",
    "MAX_ACQUISITIONS",
    "MAX_ACQUISITION_NOTE",
    "MAX_BOTTLE_ML",
    "MAX_CONSUMPTION",
    "MAX_CONSUMPTION_NOTE",
    "MAX_HISTORY_LIMIT",
    "MAX_IMPORT_ITEMS",
    "MAX_LOCATION",
    "MAX_NOTE",
    "MAX_OPENED",
    "MAX_OPENED_NOTE",
    "MAX_QUANTITY",
    "MAX_RESTORE_BYTES",
    "MAX_SOURCE",
    "MAX_SOURCES_LISTED",
    "MAX_TAG",
    "MAX_TAGS",
    "MAX_TEXT",
    "MAX_USER_ID",
    "MAX_VALUE_CENTS",
    "MAX_WINES",
    "MAX_YEAR",
    "MIN_AT_YEAR",
    "MIN_BOTTLE_ML",
    "MIN_YEAR",
    "OPENED_FIELDS",
    "OPEN_LISTED_MAX",
    "OPEN_STATES",
    "ORIGIN_FIELDS",
    "OVERVIEW_TEXT_MAX",
    "OVERVIEW_URGENT_MAX",
    "OpenedRecord",
    "PRESERVATIONS",
    "PRIORITY_STATUSES",
    "RESERVATION_FIELDS",
    "RESTORE_CHUNK",
    "RUNWAY_DAYS",
    "SAVE_FIELDS",
    "STATS_TOP",
    "STATUSES",
    "STORED_FIELDS",
    "UndoBook",
    "UndoEntry",
    "VINTAGE_KINDS",
    "WINE_TYPES",
    "Wine",
    "drinking_events",
    "drinking_overview",
    "drinking_status",
    "duplicate_key",
    "export_json",
    "fill_entry_values",
    "fold_search",
    "keeping_days",
    "new_wine_fields",
    "normalize_text",
    "open_days",
    "open_state",
    "parse_export",
    "priority_sort_key",
    "require_known_keys",
    "summarize",
    "unpack_export",
    "validate_acquisition_entry",
    "validate_consumption_entry",
    "validate_delta",
    "validate_field",
    "validate_fields",
    "validate_log",
    "validate_opened_record",
    "validate_quantity",
    "validate_revision",
    "validate_source",
    "validate_stored_wine",
    "validate_tag",
    "apply_undo",
)


@pytest.mark.parametrize("name", PUBLIC_NAMES)
def test_inventory_still_offers(name: str) -> None:
    assert hasattr(inventory, name)


def test_inventory_offers_the_private_names_the_tests_use() -> None:
    for name in ("_LABELS", "_SUBJECTS", "_invalid", "_field_invalid", "_parsed_at"):
        assert hasattr(inventory, name), name


def test_the_package_root_still_offers_its_names() -> None:
    import custom_components.wine_inventory as root

    for name in (
        "WineInventory",
        "WineInventoryConfigEntry",
        "async_get_inventory",
        "BUNDLE_PATH",
        "CARD_BUNDLE_PATH",
        "KNOWLEDGE_DIR",
        "PLATFORMS",
        "async_setup",
        "async_setup_entry",
        "async_unload_entry",
        "async_remove_entry",
    ):
        assert hasattr(root, name), name
