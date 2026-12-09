"""What shall we open? (V-27, B.8.14): the rules, the command and the action."""

import uuid
from datetime import UTC, date
from typing import Any
from zoneinfo import ZoneInfo

import pytest
import voluptuous as vol
from homeassistant.auth.const import GROUP_ID_READ_ONLY
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.wine_inventory.const import DOMAIN
from custom_components.wine_inventory.errors import InventoryError
from custom_components.wine_inventory.model import ANY_LOCATION
from custom_components.wine_inventory.suggest import parse_request, suggest

from .test_action_and_sensors import add
from .test_websocket_api import token_for

BERLIN = ZoneInfo("Europe/Berlin")
YEAR = 2026
TODAY = date(2026, 6, 10)

# --- The rules, without Home Assistant ----------------------------------------


def make_wine(name: str, **fields: Any) -> dict[str, Any]:
    """A wine as the stock holds it; ready in 2026 unless the window says else."""
    wine = {
        "id": str(uuid.uuid4()),
        "name": name,
        "producer": None,
        "vintage": 2020,
        "vintage_kind": "known",
        "wine_type": "red",
        "bottle_size_ml": 750,
        "quantity": 2,
        "value_cents": None,
        "drink_from": 2024,
        "drink_until": 2032,
        "grape": None,
        "location": None,
        "tags": [],
        "reserved": 0,
        **fields,
    }
    return wine


def drunk(wine: dict[str, Any], at: str, reason: str = "drunk") -> dict[str, Any]:
    """A consumption entry of one bottle."""
    return {
        "id": str(uuid.uuid4()),
        "wine_id": wine["id"],
        "at": at,
        "count": 1,
        "reason": reason,
    }


def opened(wine: dict[str, Any], at: str, preservation: str = "standard"):
    """An open-bottle record."""
    return {
        "id": str(uuid.uuid4()),
        "wine_id": wine["id"],
        "opened_at": at,
        "preservation": preservation,
        "note": None,
    }


def run(
    wines: list[dict[str, Any]],
    log: list[dict[str, Any]] | None = None,
    records: list[dict[str, Any]] | None = None,
    archive: list[dict[str, Any]] | None = None,
    tz: Any = UTC,
    today: date = TODAY,
    **fields: Any,
) -> dict[str, Any]:
    """Run the rules with count 5 unless told otherwise."""
    fields.setdefault("count", 5)
    return suggest(
        {wine["id"]: wine for wine in wines},
        {wine["id"]: wine for wine in archive or []},
        log or [],
        records or [],
        year=YEAR,
        today=today,
        tz=tz,
        request=parse_request(**fields),
    )


def names(result: dict[str, Any], wines: list[dict[str, Any]]) -> list[str]:
    """The names of the suggestions, in order."""
    by_id = {wine["id"]: wine["name"] for wine in wines}
    return [by_id[item["wine_id"]] for item in result["suggestions"]]


def test_the_status_decides_first() -> None:
    """Past its window, due soon, ready, then no window (step 1)."""
    unknown = make_wine("A unknown", drink_from=None, drink_until=None)
    ready = make_wine("B ready")
    soon = make_wine("C soon", drink_until=2027)
    past = make_wine("D past", drink_from=2010, drink_until=2020)
    wines = [unknown, ready, soon, past]
    result = run(wines)
    assert names(result, wines) == ["D past", "C soon", "B ready", "A unknown"]
    assert [item["status"] for item in result["suggestions"]] == [
        "past_window",
        "due_soon",
        "ready",
        "unknown",
    ]
    assert result["as_of_year"] == YEAR


def test_too_early_empty_and_reserved_wines_are_left_out() -> None:
    """Only a wine with a free bottle and a status that can be drunk (candidates)."""
    early = make_wine("Early", drink_from=2030, drink_until=2040)
    gone = make_wine("Gone", quantity=0)
    held = make_wine("Held", quantity=2, reserved=2)
    spare = make_wine("Spare", quantity=2, reserved=1)
    wines = [early, gone, held, spare]
    result = run(wines)
    assert names(result, wines) == ["Spare"]
    assert result["suggestions"][0]["free_bottles"] == 1


def test_a_wine_with_an_open_bottle_is_not_suggested_again() -> None:
    """Whatever the state of the open bottle, even past its time."""
    fresh = make_wine("Fresh open")
    stale = make_wine("Stale open")
    other = make_wine("Other")
    wines = [fresh, stale, other]
    records = [
        opened(fresh, "2026-06-09T10:00:00+00:00"),
        opened(stale, "2026-05-01T10:00:00+00:00"),
    ]
    assert names(run(wines, records=records), wines) == ["Other"]


def test_the_open_list_shows_bottles_that_still_keep_longest_open_first() -> None:
    """``fresh`` and ``last_day`` only; a bottle past its time is not listed."""
    first = make_wine("First", wine_type="white")
    second = make_wine("Second", wine_type="white")
    last_day = make_wine("Last day", wine_type="white")
    stale = make_wine("Stale", wine_type="white")
    wines = [first, second, last_day, stale]
    records = [
        opened(second, "2026-06-09T10:00:00+00:00"),
        opened(first, "2026-06-07T10:00:00+00:00"),
        opened(last_day, "2026-06-05T10:00:00+00:00"),  # 5 days: the last day
        opened(stale, "2026-06-04T10:00:00+00:00"),  # 6 days: past
    ]
    result = run(wines, records=records)
    assert [record["wine_id"] for record in result["open"]] == [
        last_day["id"],
        first["id"],
        second["id"],
    ]
    assert result["open"][0]["keeps_max_days"] == 5
    assert result["suggestions"] == []


def test_open_days_follow_the_local_day() -> None:
    """Opened at 00:30 Berlin time on the 5th is five days old on the 10th."""
    wine = make_wine("Late", wine_type="white")
    # 2026-06-04 22:30 UTC is 00:30 on the 5th in Berlin. White wine keeps up to
    # five days: the last day in Berlin, past its time counted in UTC.
    record = opened(wine, "2026-06-04T22:30:00+00:00")
    in_berlin = run([wine], records=[record], tz=BERLIN)
    assert [item["id"] for item in in_berlin["open"]] == [record["id"]]
    assert run([wine], records=[record], tz=UTC)["open"] == []


def test_a_recent_drunk_bottle_goes_last_within_its_status() -> None:
    """Step 2 orders within the status only, never across it."""
    recent = make_wine("A recent", drink_until=2026)
    calm = make_wine("B calm", drink_until=2027)
    past_recent = make_wine("C past recent", drink_from=2010, drink_until=2020)
    wines = [recent, calm, past_recent]
    log = [
        drunk(recent, "2026-05-20T10:00:00+00:00"),
        drunk(past_recent, "2026-06-09T10:00:00+00:00"),
    ]
    # Without the rule "A recent" would come first (earlier end of the window).
    assert names(run(wines, log), wines) == ["C past recent", "B calm", "A recent"]


@pytest.mark.parametrize(
    ("at", "recent"),
    [
        ("2026-05-11T10:00:00+00:00", True),  # 30 days ago
        ("2026-05-10T10:00:00+00:00", False),  # 31 days ago
    ],
)
def test_the_recent_rule_counts_thirty_days(at: str, recent: bool) -> None:
    """Thirty days still count, the 31st does not."""
    once = make_wine("A once", drink_until=2030)
    other = make_wine("B other", drink_until=2033)
    wines = [once, other]
    expected = ["B other", "A once"] if recent else ["A once", "B other"]
    assert names(run(wines, [drunk(once, at)]), wines) == expected


def test_only_drunk_bottles_make_a_wine_recent() -> None:
    """A gift or another withdrawal does not."""
    a = make_wine("A", drink_until=2030)
    b = make_wine("B", drink_until=2033)
    log = [drunk(a, "2026-06-09T10:00:00+00:00", reason="gifted")]
    assert names(run([a, b], log), [a, b]) == ["A", "B"]
    assert run([a, b], log)["suggestions"][0]["last_drunk_at"] is None


def test_the_recent_days_are_local_days() -> None:
    """23:30 on the 10th of May in Berlin is 21:30 UTC: the same day in both."""
    # 2026-05-10 22:30 UTC is 00:30 on 11 May in Berlin: 30 days before 10 June.
    at = "2026-05-10T22:30:00+00:00"
    once = make_wine("A once", drink_until=2030)
    other = make_wine("B other", drink_until=2033)
    wines = [once, other]
    log = [drunk(once, at)]
    assert names(run(wines, log, tz=BERLIN), wines) == ["B other", "A once"]
    assert names(run(wines, log, tz=UTC), wines) == ["A once", "B other"]


def test_the_last_drunk_reason_counts_local_days() -> None:
    """The days of ``last_drunk`` are local calendar days, not 24 hour spans."""
    wine = make_wine("W")
    # 22:30 UTC on 8 June is 00:30 on the 9th in Berlin: one day before the 10th.
    log = [drunk(wine, "2026-06-08T22:30:00+00:00")]
    berlin = run([wine], log, tz=BERLIN)["suggestions"][0]
    assert {"code": "last_drunk", "days": 1} in berlin["reasons"]
    assert berlin["last_drunk_at"] == "2026-06-08T22:30:00+00:00"
    utc = run([wine], log, tz=UTC)["suggestions"][0]
    assert {"code": "last_drunk", "days": 2} in utc["reasons"]


def test_the_latest_drunk_entry_gives_the_last_drunk_day() -> None:
    """The log may hold older entries after newer ones."""
    wine = make_wine("W")
    log = [
        drunk(wine, "2026-06-09T10:00:00+00:00"),
        drunk(wine, "2026-01-01T10:00:00+00:00"),
    ]
    item = run([wine], log)["suggestions"][0]
    assert item["last_drunk_at"] == "2026-06-09T10:00:00+00:00"
    assert {"code": "last_drunk", "days": 1} in item["reasons"]


def test_the_same_kind_drunk_in_a_week_goes_last() -> None:
    """Same wine type and grape as a bottle drunk in the last 7 days."""
    taken = make_wine("Taken", grape="Riesling", wine_type="white")
    same = make_wine("A same", grape=" riesling ", wine_type="white", drink_until=2030)
    calm = make_wine("B calm", grape="Silvaner", wine_type="white", drink_until=2033)
    log = [drunk(taken, "2026-06-04T10:00:00+00:00")]  # 6 days ago
    assert names(run([same, calm], log, archive=[taken]), [same, calm]) == [
        "B calm",
        "A same",
    ]


def test_the_grape_rule_needs_wine_type_and_a_grape() -> None:
    """Another wine type, an empty grape or an eighth day do not count."""
    taken = make_wine("Taken", grape="Riesling", wine_type="white")
    sparkling = make_wine(
        "A sparkling", grape="Riesling", wine_type="sparkling", drink_until=2030
    )
    plain = make_wine("B plain", grape=None, wine_type="white", drink_until=2031)
    calm = make_wine("C calm", grape="Silvaner", wine_type="white", drink_until=2033)
    wines = [sparkling, plain, calm]
    log = [drunk(taken, "2026-06-04T10:00:00+00:00")]
    assert names(run(wines, log, archive=[taken]), wines) == [
        "A sparkling",
        "B plain",
        "C calm",
    ]
    # Eight days ago: the rule no longer applies to a wine of the same kind.
    same = make_wine("A same", grape="Riesling", wine_type="white", drink_until=2030)
    old = [drunk(taken, "2026-06-02T10:00:00+00:00")]
    assert names(run([same, calm], old, archive=[taken]), [same, calm]) == [
        "A same",
        "C calm",
    ]
    # Both without a grape: never the same kind.
    nameless = make_wine("N", grape=None, wine_type="white", drink_until=2030)
    gap = make_wine("O", grape=None, wine_type="white", drink_until=2030)
    nothing = [drunk(gap, "2026-06-09T10:00:00+00:00")]
    other = make_wine("P", grape=None, wine_type="white", drink_until=2033)
    result = run([nameless, other], nothing, archive=[gap])
    assert names(result, [nameless, other]) == ["N", "P"]


def test_the_grape_of_an_archived_wine_counts() -> None:
    """The log holds entries of wines that are gone; their grape still counts."""
    gone = make_wine("Gone", grape="Merlot", quantity=0)
    same = make_wine("A same", grape="Merlot", drink_until=2030)
    calm = make_wine("B calm", grape="Syrah", drink_until=2033)
    wines = [same, calm]
    log = [drunk(gone, "2026-06-09T10:00:00+00:00")]
    assert names(run(wines, log, archive=[gone]), wines) == ["B calm", "A same"]
    assert names(run(wines, log), wines) == ["A same", "B calm"]


def test_the_earliest_end_of_the_window_comes_first() -> None:
    """Step 3, within one status and one recent state."""
    late = make_wine("A late", drink_until=2035, quantity=6)
    early = make_wine("B early", drink_until=2028)
    wines = [late, early]
    assert names(run(wines), wines) == ["B early", "A late"]


def test_more_free_bottles_come_first() -> None:
    """Step 4: the wine that can spare one; reserved bottles are not free."""
    few = make_wine("A few", quantity=2)
    many = make_wine("B many", quantity=6)
    held = make_wine("C held", quantity=9, reserved=8)
    wines = [few, many, held]
    assert names(run(wines), wines) == ["B many", "A few", "C held"]


def test_the_name_and_then_the_id_break_the_last_ties() -> None:
    """Step 5, compared as in the priority order (folded)."""
    b = make_wine("b wine")
    a = make_wine("Alpha")
    c = make_wine("Zeta")
    first = make_wine("same name", id="00000000-0000-4000-8000-000000000001")
    second = make_wine("Same Name", id="00000000-0000-4000-8000-000000000002")
    wines = [c, b, a]
    assert names(run(wines), wines) == ["Alpha", "b wine", "Zeta"]
    pair = [second, first]
    assert [item["wine_id"] for item in run(pair)["suggestions"]] == [
        first["id"],
        second["id"],
    ]


def test_the_variety_rule_skips_the_same_kind_while_others_are_left() -> None:
    """The three are not all Riesling."""
    one = make_wine("1", grape="Riesling", wine_type="white", drink_until=2028)
    two = make_wine("2", grape="riesling", wine_type="white", drink_until=2029)
    three = make_wine("3", grape="Merlot", drink_until=2031)
    four = make_wine("4", grape=None, drink_until=2032)
    wines = [one, two, three, four]
    assert names(run(wines, count=3), wines) == ["1", "3", "4"]


def test_the_variety_rule_fills_up_with_what_was_skipped() -> None:
    """When no other kind is left, the skipped ones follow in their order."""
    one = make_wine("1", grape="Riesling", wine_type="white", drink_until=2028)
    two = make_wine("2", grape="Riesling", wine_type="white", drink_until=2029)
    three = make_wine("3", grape="Riesling", wine_type="white", drink_until=2031)
    four = make_wine("4", grape="Merlot", drink_until=2030)
    wines = [one, two, three, four]
    assert names(run(wines, count=3), wines) == ["1", "4", "2"]
    assert names(run(wines, count=4), wines) == ["1", "4", "2", "3"]


def test_a_wine_without_a_grape_is_never_skipped() -> None:
    """Two wines of one type without a grape are both suggested."""
    one = make_wine("1", drink_until=2028)
    two = make_wine("2", drink_until=2029)
    three = make_wine("3", grape="Merlot", drink_until=2031)
    wines = [one, two, three]
    assert names(run(wines, count=2), wines) == ["1", "2"]


def test_the_same_wine_in_two_places_counts_as_one_kind() -> None:
    """Two variants of one wine (name and producer) are not both suggested first."""
    cellar = make_wine("Barolo", producer="Vietti", location="Cellar", drink_until=2028)
    fridge = make_wine("barolo", producer="vietti", location="Fridge", drink_until=2029)
    other = make_wine("Chianti", drink_until=2031)
    wines = [cellar, fridge, other]
    assert names(run(wines, count=2), wines) == ["Barolo", "Chianti"]
    assert names(run(wines, count=3), wines) == ["Barolo", "Chianti", "barolo"]


def test_the_number_of_suggestions_is_the_count() -> None:
    """The default is three, the largest five."""
    wines = [make_wine(str(number), drink_until=2030 + number) for number in range(8)]
    assert len(run(wines, count=None)["suggestions"]) == 3
    assert len(run(wines, count=1)["suggestions"]) == 1
    assert len(run(wines, count=5)["suggestions"]) == 5
    assert len(run(wines[:2], count=5)["suggestions"]) == 2


def test_the_wine_type_filter() -> None:
    """Only wines of this type."""
    red = make_wine("Red")
    white = make_wine("White", wine_type="white")
    wines = [red, white]
    assert names(run(wines, wine_type="white"), wines) == ["White"]


def test_the_tag_filter_needs_all_tags_compared_as_tags() -> None:
    """Case and spacing do not matter; every tag must be on the wine."""
    both = make_wine("Both", tags=["For guests", "Gift"])
    one = make_wine("One", tags=["for guests"])
    none = make_wine("None")
    wines = [both, one, none]
    assert names(run(wines, tags=["FOR  guests"]), wines) == ["Both", "One"]
    assert names(run(wines, tags=["for guests", "gift"]), wines) == ["Both"]
    assert names(run(wines, tags=[]), wines) == ["Both", "None", "One"]


def test_the_location_filter() -> None:
    """Compared like a name; empty text or null means without a place."""
    cellar = make_wine("Cellar", location="Cellar Rack 2")
    fridge = make_wine("Fridge", location="Fridge")
    nowhere = make_wine("Nowhere")
    wines = [cellar, fridge, nowhere]
    assert names(run(wines, location=" cellar  rack 2"), wines) == ["Cellar"]
    assert names(run(wines, location=""), wines) == ["Nowhere"]
    assert names(run(wines, location=None), wines) == ["Nowhere"]
    assert names(run(wines, location=ANY_LOCATION), wines) == [
        "Cellar",
        "Fridge",
        "Nowhere",
    ]


def test_excluded_wines_are_left_out_and_unknown_ids_ignored() -> None:
    """The panel sends what it showed; an ID that does not exist is no error."""
    a = make_wine("A", drink_until=2030)
    b = make_wine("B", drink_until=2028)
    wines = [a, b]
    result = run(wines, exclude=[a["id"], str(uuid.uuid4())])
    assert names(result, wines) == ["B"]


def test_the_reasons() -> None:
    """Codes with numbers: the status, the last drink, many bottles from three."""
    past = make_wine("Past", drink_from=2010, drink_until=2020, quantity=3)
    soon = make_wine("Soon", drink_until=2027)
    ready = make_wine("Ready", drink_from=2021, drink_until=2034, quantity=2)
    none = make_wine("None", drink_from=None, drink_until=None)
    wines = [past, soon, ready, none]
    log = [drunk(soon, "2026-01-10T10:00:00+00:00")]
    by_name = {
        wine["name"]: item["reasons"]
        for wine, item in zip(
            [past, soon, ready, none], run(wines, log)["suggestions"], strict=True
        )
    }
    assert by_name["Past"] == [
        {"code": "past_window", "drink_until": 2020},
        {"code": "never_drunk"},
        {"code": "bottles", "count": 3},
    ]
    assert by_name["Soon"] == [
        {"code": "due_soon", "drink_until": 2027},
        {"code": "last_drunk", "days": 151},
    ]
    assert by_name["Ready"] == [
        {"code": "ready", "drink_from": 2021},
        {"code": "never_drunk"},
    ]
    assert by_name["None"] == [{"code": "no_window"}, {"code": "never_drunk"}]


def test_each_suggestion_has_the_documented_fields() -> None:
    """The command's fields; the action adds the names."""
    wine = make_wine("W", producer="P", location="Rack")
    item = run([wine])["suggestions"][0]
    assert set(item) == {
        "wine_id",
        "status",
        "drink_from",
        "drink_until",
        "free_bottles",
        "last_drunk_at",
        "reasons",
    }
    assert (item["drink_from"], item["drink_until"]) == (2024, 2032)
    detailed = suggest(
        {wine["id"]: wine},
        {},
        [],
        [],
        year=YEAR,
        today=TODAY,
        tz=UTC,
        request=parse_request(),
        details=True,
    )["suggestions"][0]
    assert detailed["name"] == "W"
    assert detailed["producer"] == "P"
    assert detailed["vintage"] == 2020
    assert detailed["vintage_kind"] == "known"
    assert detailed["wine_type"] == "red"
    assert detailed["location"] == "Rack"


def test_an_empty_stock_gives_an_empty_answer() -> None:
    """An empty list is a valid answer."""
    assert run([]) == {"as_of_year": YEAR, "open": [], "suggestions": []}


@pytest.mark.parametrize(
    ("fields", "key", "field"),
    [
        ({"count": 0}, "invalid_integer", "count"),
        ({"count": 6}, "invalid_integer", "count"),
        ({"count": "3"}, "invalid_integer", "count"),
        ({"count": True}, "invalid_integer", "count"),
        ({"wine_type": "green"}, "unknown_value", "wine_type"),
        ({"tags": "gift"}, "tags_list_required", "tags"),
        ({"tags": [3]}, "text_required", "tags"),
        ({"tags": ["a,b"]}, "tag_comma", "tags"),
        ({"tags": [str(n) for n in range(9)]}, "too_many_tags", "tags"),
        ({"location": 5}, "text_required", "location"),
        ({"exclude": "x"}, "tags_list_required", "wine_id"),
        ({"exclude": [1]}, "text_required", "wine_id"),
    ],
)
def test_bad_fields_are_invalid_input(fields: dict, key: str, field: str) -> None:
    """The existing keys, with the field they name."""
    with pytest.raises(InventoryError) as raised:
        parse_request(**fields)
    assert raised.value.code == "invalid_input"
    assert raised.value.key == key
    assert raised.value.placeholders["field"] == field


def test_too_many_excluded_wines_are_refused() -> None:
    """Fifty at most; the key is the panel's text for too many wines."""
    with pytest.raises(InventoryError) as raised:
        parse_request(exclude=["x"] * 51)
    assert raised.value.code == "invalid_input"
    assert raised.value.key == "too_many_wines"
    assert raised.value.placeholders == {"maximum": 50}


def test_the_largest_valid_requests_are_accepted() -> None:
    """Five wines, fifty excluded IDs, eight tags."""
    request = parse_request(
        count=5,
        exclude=[str(n) for n in range(50)],
        tags=[str(n) for n in range(8)],
    )
    assert request.count == 5
    assert len(request.exclude) == 50
    assert len(request.tags) == 8


# --- The command and the action -----------------------------------------------


@pytest.fixture
async def cellar(hass: HomeAssistant, entry, freezer) -> dict[str, str]:
    """Wines of every kind in 2026, in Berlin time."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to("2026-06-10T10:00:00+00:00")
    return {
        "past": await add(
            entry,
            name="Alt",
            quantity=2,
            drink_from=2015,
            drink_until=2020,
            grape="Merlot",
            tags=["gift"],
        ),
        "soon": await add(
            entry,
            name="Bald",
            quantity=4,
            wine_type="white",
            drink_from=2022,
            drink_until=2027,
            location="Fridge",
        ),
        "ready": await add(
            entry, name="Reif", quantity=1, drink_from=2024, drink_until=2032
        ),
        "early": await add(
            entry, name="Jung", quantity=4, drink_from=2030, drink_until=2040
        ),
        "held": await add(entry, name="Reserviert", quantity=1),
    }


async def test_the_command_answers_with_the_rules(entry, cellar, connect) -> None:
    """Order by status; reserved, too early and open wines are left out."""
    panel = await connect()
    await panel.ok(
        "save",
        revision=await panel.revision(),
        wine_id=cellar["held"],
        fields={"reserved": 1},
    )
    result = await panel.ok("suggest")
    assert result["as_of_year"] == 2026
    assert [item["wine_id"] for item in result["suggestions"]] == [
        cellar["past"],
        cellar["soon"],
        cellar["ready"],
    ]
    assert result["open"] == []
    assert "name" not in result["suggestions"][0]

    await panel.ok("open", wine_id=cellar["ready"], withdraw=False)
    result = await panel.ok("suggest", count=1)
    assert [item["wine_id"] for item in result["suggestions"]] == [cellar["past"]]
    assert [item["wine_id"] for item in result["open"]] == [cellar["ready"]]
    assert result["open"][0]["keeps_max_days"] == 5


async def test_the_command_filters_and_excludes(entry, cellar, connect) -> None:
    """The type, the tags, the place and the shown wines."""
    panel = await connect()

    def ids(result: dict) -> list[str]:
        return [item["wine_id"] for item in result["suggestions"]]

    assert ids(await panel.ok("suggest", wine_type="white")) == [cellar["soon"]]
    assert ids(await panel.ok("suggest", tags=["GIFT"])) == [cellar["past"]]
    assert ids(await panel.ok("suggest", location="fridge")) == [cellar["soon"]]
    no_place = await panel.ok("suggest", location="", count=5)
    assert cellar["soon"] not in ids(no_place)
    assert cellar["past"] in ids(no_place)
    shown = await panel.ok("suggest", count=2)
    rest = await panel.ok("suggest", exclude=ids(shown), count=5)
    assert not set(ids(shown)) & set(ids(rest))
    assert await panel.ok("suggest", exclude=[str(uuid.uuid4())], count=1)


async def test_the_command_counts_days_in_the_local_zone(
    hass: HomeAssistant, entry, cellar, connect, freezer
) -> None:
    """A bottle taken at 23:30 Berlin time was taken on that local day."""
    panel = await connect()
    # 21:30 UTC is 23:30 in Berlin.
    freezer.move_to("2026-06-08T21:30:00+00:00")
    await panel.ok("adjust", wine_id=cellar["past"], delta=-1)
    freezer.move_to("2026-06-09T22:10:00+00:00")  # 00:10 on the 10th in Berlin
    result = await panel.ok("suggest", count=1)
    reasons = result["suggestions"][0]["reasons"]
    assert {"code": "last_drunk", "days": 2} in reasons
    assert result["suggestions"][0]["last_drunk_at"].startswith("2026-06-08T21:30")


async def test_the_command_rejects_bad_fields(entry, cellar, connect) -> None:
    """``invalid_input`` with the key of the field."""
    panel = await connect()
    for fields, key in (
        ({"count": 9}, "invalid_integer"),
        ({"wine_type": "green"}, "unknown_value"),
        ({"tags": "gift"}, "tags_list_required"),
        ({"exclude": ["x"] * 51}, "too_many_wines"),
    ):
        error = await panel.error_response("invalid_input", "suggest", **fields)
        assert error["translation_key"] == key


async def test_read_only_users_may_ask_the_command(
    hass: HomeAssistant, entry, cellar, connect
) -> None:
    """Read permission, as ``list``."""
    panel = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    assert (await panel.ok("suggest"))["suggestions"]


async def call_suggest(
    hass: HomeAssistant, context: Context | None = None, **data: Any
) -> dict[str, Any]:
    """Call the action and return its response."""
    return await hass.services.async_call(
        DOMAIN, "suggest", data, blocking=True, return_response=True, context=context
    )


async def test_the_action_names_the_wines(
    hass: HomeAssistant, entry, cellar, hass_read_only_user
) -> None:
    """Every suggestion carries the name fields; read-only users may call it."""
    response = await call_suggest(hass, Context(user_id=hass_read_only_user.id))
    first = response["suggestions"][0]
    assert first["wine_id"] == cellar["past"]
    assert first["name"] == "Alt"
    assert set(first) >= {
        "name",
        "producer",
        "vintage",
        "vintage_kind",
        "wine_type",
        "location",
        "reasons",
    }
    await entry.runtime_data.async_open(wine_id=cellar["ready"], withdraw=False)
    response = await call_suggest(hass, count=1)
    assert response["open"][0]["name"] == "Reif"
    assert response["open"][0]["wine_id"] == cellar["ready"]
    assert len(response["suggestions"]) == 1


async def test_the_action_filters(hass: HomeAssistant, entry, cellar) -> None:
    """The same fields as the command."""
    only = await call_suggest(hass, tags=["gift"], location="")
    assert [item["wine_id"] for item in only["suggestions"]] == [cellar["past"]]
    shown = await call_suggest(hass, count=2)
    ids = [item["wine_id"] for item in shown["suggestions"]]
    rest = await call_suggest(hass, count=5, exclude=ids)
    assert not set(ids) & {item["wine_id"] for item in rest["suggestions"]}


async def test_the_action_rejects_bad_input(hass: HomeAssistant, entry, cellar) -> None:
    """The schema refuses an unknown type, the rules a count out of range."""
    with pytest.raises(vol.Invalid):
        await call_suggest(hass, wine_type="green")
    with pytest.raises(ServiceValidationError):
        await call_suggest(hass, count=6)
    with pytest.raises(ServiceValidationError):
        await call_suggest(hass, exclude=["x"] * 51)
