"""The price of an action, in euros, without Home Assistant."""

import pytest

from custom_components.wine_inventory.validation import euros_to_cents


@pytest.mark.parametrize(
    ("value", "cents"),
    [
        (0, 0),
        (12, 1200),
        (12.5, 1250),
        ("12.50", 1250),
        (" 7.05 ", 705),
        ("100000", 10_000_000),
    ],
)
def test_prices_become_cents(value, cents) -> None:
    assert euros_to_cents(value) == cents


@pytest.mark.parametrize(
    ("value", "message"),
    [
        (True, "expected a price in euros"),
        (None, "expected a price in euros"),
        ("abc", "expected a price in euros"),
        ("NaN", "at most two decimals"),
        ("sNaN", "expected a price in euros"),
        ("1.005", "at most two decimals"),
        ("1e-400", "at most two decimals"),
        (-1, "price from 0 to 100000 euros"),
        ("100000.01", "price from 0 to 100000 euros"),
    ],
)
def test_refused_prices_say_why(value, message) -> None:
    with pytest.raises(ValueError, match=message):
        euros_to_cents(value)
