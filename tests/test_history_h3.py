"""Rating, months, CSV export and gzip restore (B.8.8, H3, F-60 to F-62)."""

import base64
import csv
import gzip
import io
import json
import uuid
import zlib
from datetime import UTC, date
from typing import Any
from zoneinfo import ZoneInfo

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import HomeAssistant

from custom_components.wine_inventory import inventory as inventory_module
from custom_components.wine_inventory.inventory import (
    KEEP,
    MAX_RESTORE_BYTES,
    Inventory,
    export_json,
    parse_export,
    unpack_export,
)

from .test_history import archived_stock, book, history_stock
from .test_inventory import LATER, NOW, add, rejected
from .test_websocket_api import stored, token_for

BERLIN = ZoneInfo("Europe/Berlin")
TODAY = date(2027, 1, 5)


def rows(text: str, delimiter: str) -> list[list[str]]:
    """Parse a CSV text without its BOM."""
    assert text.startswith("﻿")
    return list(csv.reader(io.StringIO(text[1:], newline=""), delimiter=delimiter))


def gzip_base64(text: str | bytes) -> str:
    """Pack an export text like the panel does."""
    data = text.encode() if isinstance(text, str) else text
    return base64.b64encode(gzip.compress(data)).decode()


# --- Rating ----------------------------------------------------------------------


def test_a_withdrawal_has_no_rating() -> None:
    """Only the later edit sets a rating."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)

    stock.adjust(wine_id, -1, now=LATER)

    assert stock.consumption[0]["rating"] is None


def test_update_consumption_keeps_sets_and_clears_the_rating() -> None:
    """Missing keeps it, a number sets it, null clears it."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, LATER)

    stock.update_consumption(entry_id, "drunk", None, rating=4)
    assert stock.consumption[0]["rating"] == 4
    stock.update_consumption(entry_id, "gifted", "x")
    assert stock.consumption[0]["rating"] == 4
    stock.update_consumption(entry_id, "gifted", "x", rating=KEEP)
    assert stock.consumption[0]["rating"] == 4
    stock.update_consumption(entry_id, "gifted", "x", rating=None)
    assert stock.consumption[0]["rating"] is None
    for rating in (1, 5):
        stock.update_consumption(entry_id, "drunk", None, rating=rating)
        assert stock.consumption[0]["rating"] == rating


@pytest.mark.parametrize("rating", [0, 6, -1, "3", 3.0, True, [], {}])
def test_a_wrong_rating_is_refused_and_changes_nothing(rating: Any) -> None:
    """``invalid_integer`` with the field ``rating``."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, LATER, note="keep")

    error = rejected(
        "invalid_input",
        stock.update_consumption,
        entry_id,
        "gifted",
        "other",
        rating=rating,
    )

    assert error.key == "invalid_integer"
    assert error.placeholders["field"] == "rating"
    assert (stock.consumption[0]["reason"], stock.consumption[0]["note"]) == (
        "drunk",
        "keep",
    )


def test_the_note_may_have_500_characters() -> None:
    """The longer note of H3; one line as before."""
    stock = Inventory()
    wine_id = add(stock, quantity=2)
    entry_id = book(stock, wine_id, LATER)

    stock.update_consumption(entry_id, "drunk", "ä" * 500)
    assert stock.consumption[0]["note"] == "ä" * 500
    error = rejected(
        "invalid_input", stock.update_consumption, entry_id, "drunk", "x" * 501
    )
    assert error.key == "text_too_long"
    assert error.placeholders == {"field": "note", "max": 500}
    rejected("invalid_input", stock.update_consumption, entry_id, "drunk", "a\nb")


def test_export_format_4_needs_a_valid_rating_key() -> None:
    """Format 4 carries the rating; a missing or wrong one is refused."""
    stock, _, _ = archived_stock()
    stock.consumption[0]["rating"] = 5
    document = json.loads(export_json(stock))

    assert [e["rating"] for e in document["consumption"]] == [5, None, None]
    assert parse_export(json.dumps(document))[1] == stock.consumption
    del document["consumption"][1]["rating"]
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "consumption_fields_missing"
    document["consumption"][1]["rating"] = 6
    error = rejected("invalid_input", parse_export, json.dumps(document))
    assert error.key == "invalid_integer"


def test_restore_of_format_3_sets_no_rating() -> None:
    """An older log has no ratings; the entries get null."""
    stock = Inventory()
    wine_id = add(stock, quantity=3)
    book(stock, wine_id, NOW)
    book(stock, wine_id, LATER)
    document = json.loads(export_json(stock))
    document["format_version"] = 3
    del document["archive"]
    for entry in document["consumption"]:
        del entry["rating"]
        del entry["value_cents"]

    _, consumption, archive = parse_export(json.dumps(document))

    assert archive == {}
    assert [e["rating"] for e in consumption] == [None, None]


# --- Months and totals ---------------------------------------------------------------


def test_months_use_the_local_month_newest_first() -> None:
    """23:30 UTC on 31 December is already January in Berlin."""
    stock, ids = history_stock()

    berlin = stock.history(BERLIN)["months"]
    utc = stock.history(UTC)["months"]

    zero = {"drunk": 0, "gifted": 0, "other": 0}
    assert berlin == [
        {"month": "2027-01", "bottles": 2, "by_reason": {**zero, "drunk": 2}},
        {"month": "2026-03", "bottles": 1, "by_reason": {**zero, "other": 1}},
        {"month": "2026-01", "bottles": 1, "by_reason": {**zero, "gifted": 1}},
        {"month": "2025-06", "bottles": 1, "by_reason": {**zero, "drunk": 1}},
    ]
    assert [(m["month"], m["bottles"]) for m in utc] == [
        ("2027-01", 1),
        ("2026-12", 1),
        ("2026-03", 1),
        ("2026-01", 1),
        ("2025-06", 1),
    ]


def test_the_year_filter_follows_the_local_time_too() -> None:
    """The entry of 23:30 UTC belongs to 2027 in Berlin and to 2026 in UTC."""
    stock, ids = history_stock()

    assert [m["month"] for m in stock.history(BERLIN, year=2027)["months"]] == [
        "2027-01"
    ]
    assert stock.history(BERLIN, year=2027)["totals"]["bottles"] == 2
    assert [m["month"] for m in stock.history(UTC, year=2026)["months"]] == [
        "2026-12",
        "2026-03",
        "2026-01",
    ]


def test_months_cover_the_filtered_set_not_the_page() -> None:
    """``limit`` and ``before`` do not shorten the months; filters do."""
    stock, ids = history_stock()

    page = stock.history(BERLIN, limit=1, before=ids["e"])
    assert [e["id"] for e in page["entries"]] == [ids["d"]]
    assert sum(m["bottles"] for m in page["months"]) == 5
    drunk = stock.history(BERLIN, reason="drunk")["months"]
    assert [(m["month"], m["bottles"]) for m in drunk] == [
        ("2027-01", 2),
        ("2025-06", 1),
    ]
    assert stock.history(BERLIN, query="anna")["months"] == [
        {
            "month": "2026-01",
            "bottles": 1,
            "by_reason": {"drunk": 0, "gifted": 1, "other": 0},
        }
    ]
    assert stock.history(BERLIN, wine_id=ids["old"])["months"][0]["month"] == "2026-03"


def test_by_reason_ignores_the_reason_filter_but_nothing_else() -> None:
    """The chips keep their counts; the other totals follow all filters."""
    stock, ids = history_stock()

    everything = stock.history(BERLIN)["totals"]
    gifted = stock.history(BERLIN, reason="gifted")["totals"]
    assert gifted["by_reason"] == everything["by_reason"]
    assert (gifted["bottles"], gifted["value_cents"], gifted["unvalued"]) == (
        1,
        2000,
        0,
    )
    assert everything["by_reason"]["drunk"] == {"bottles": 3, "value_cents": 5000}
    assert everything["by_reason"]["other"] == {"bottles": 1, "value_cents": 0}

    in_2027 = stock.history(BERLIN, year=2027, reason="other")["totals"]
    assert in_2027["bottles"] == 0
    assert {k: v["bottles"] for k, v in in_2027["by_reason"].items()} == {
        "drunk": 2,
        "gifted": 0,
        "other": 0,
    }
    named = stock.history(BERLIN, query="blanc", reason="other")["totals"]
    assert named["bottles"] == 0
    assert named["by_reason"]["drunk"]["bottles"] == 1
    assert named["by_reason"]["gifted"]["bottles"] == 1


# --- CSV ---------------------------------------------------------------------------


def csv_stock() -> tuple[Inventory, dict[str, str]]:
    """Return a log with awkward texts, a vintage, no value and an archived wine."""
    stock = Inventory()
    plain = add(
        stock,
        name='Château, "Grand"',
        producer="=Evil()",
        vintage_kind="known",
        vintage=2015,
        wine_type="rose",
        quantity=5,
        value_cents=1999,
    )
    nv = add(
        stock,
        name="+Fizz",
        vintage_kind="non_vintage",
        wine_type="sparkling",
        quantity=5,
        bottle_size_ml=1500,
    )
    gone = add(stock, name="@Gone", quantity=1, value_cents=500, wine_type="red")
    ids = {
        "a": book(stock, plain, "2026-12-31T23:30:00+00:00", note='x, y; "z"'),
        "b": book(stock, nv, "2027-01-02T10:00:00+00:00", reason="gifted", note="-1"),
        "c": book(stock, gone, "2027-01-03T10:00:00+00:00", reason="other"),
    }
    stock.update_consumption(ids["a"], "drunk", 'x, y; "z"', rating=4)
    stock.set_quantity(gone, 0, now=NOW)
    stock.delete(gone)
    return stock, ids


def test_csv_english() -> None:
    """Comma, decimal point, UTF-8 BOM, CRLF, newest first, guarded cells."""
    stock, _ = csv_stock()

    result = stock.history_csv(BERLIN, "en", TODAY)

    assert result["filename"] == "wine-history-2027-01-05.csv"
    text = result["csv"]
    assert text.startswith("﻿Date,Wine,Producer,Vintage,Wine type,")
    assert text.endswith("\r\n")
    assert text.count("\n") == text.count("\r\n") == 4
    table = rows(text, ",")
    assert table[0] == [
        "Date",
        "Wine",
        "Producer",
        "Vintage",
        "Wine type",
        "Bottle size (ml)",
        "Count",
        "Reason",
        "Value per bottle",
        "Note",
        "Rating",
        "No longer in the catalog",
    ]
    assert table[1:] == [
        [
            "2027-01-03",
            "'@Gone",
            "",
            "",
            "Red",
            "750",
            "1",
            "Other",
            "5.00",
            "",
            "",
            "yes",
        ],
        [
            "2027-01-02",
            "'+Fizz",
            "",
            "NV",
            "Sparkling",
            "1500",
            "1",
            "Gifted",
            "",
            "'-1",
            "",
            "no",
        ],
        [
            "2027-01-01",
            'Château, "Grand"',
            "'=Evil()",
            "2015",
            "Rosé",
            "750",
            "1",
            "Drunk",
            "19.99",
            'x, y; "z"',
            "4",
            "no",
        ],
    ]
    # Only cells that need it are quoted.
    assert '"Château, ""Grand"""' in text
    assert '"x, y; ""z"""' in text
    assert ",Drunk,19.99," in text


def test_csv_german() -> None:
    """Semicolon, decimal comma, German texts."""
    stock, _ = csv_stock()

    result = stock.history_csv(BERLIN, "de", TODAY)

    text = result["csv"]
    assert text.startswith("﻿Datum;Wein;Erzeuger;Jahrgang;Weinart;")
    table = rows(text, ";")
    assert table[0][6:] == [
        "Anzahl",
        "Grund",
        "Wert pro Flasche",
        "Notiz",
        "Bewertung",
        "Nicht mehr im Katalog",
    ]
    assert [(r[7], r[8], r[11]) for r in table[1:]] == [
        ("Anderweitig", "5,00", "ja"),
        ("Verschenkt", "", "nein"),
        ("Getrunken", "19,99", "nein"),
    ]
    assert [r[4] for r in table[1:]] == ["Rot", "Schaumwein", "Rosé"]
    # The comma needs no quotes, the semicolon does.
    assert 'Château, "Grand"' not in text
    assert '"Château, ""Grand"""' in text
    assert ';"x, y; ""z""";' in text
    assert text.count("\n") == text.count("\r\n") == 4


def test_csv_follows_the_filters_and_the_local_date() -> None:
    """Year, reason, wine and query as in the history; no paging."""
    stock, ids = csv_stock()

    assert len(rows(stock.history_csv(BERLIN, "en", TODAY)["csv"], ",")) == 4
    assert len(rows(stock.history_csv(UTC, "en", TODAY, year=2026)["csv"], ",")) == 2
    by_reason = rows(
        stock.history_csv(BERLIN, "en", TODAY, reason="gifted")["csv"], ","
    )
    assert [r[1] for r in by_reason[1:]] == ["'+Fizz"]
    by_query = rows(stock.history_csv(BERLIN, "en", TODAY, query="évil")["csv"], ",")
    assert [r[0] for r in by_query[1:]] == ["2027-01-01"]
    rejected("invalid_input", stock.history_csv, BERLIN, "en", TODAY, reason="x")
    empty = stock.history_csv(BERLIN, "en", TODAY, year=1999)["csv"]
    assert empty.count("\r\n") == 1


def test_csv_of_an_empty_log_has_only_the_header() -> None:
    """Nothing consumed: BOM, header, CRLF."""
    result = Inventory().history_csv(UTC, "de", TODAY)

    assert result["csv"].startswith("﻿Datum;")
    assert result["csv"].count("\r\n") == 1


# --- gzip restore ---------------------------------------------------------------------


def test_unpack_export_round_trip_and_the_limit() -> None:
    """Exactly 64 MiB pass; one byte more is too large."""
    assert unpack_export(gzip_base64("héllo")) == "héllo"
    exact = gzip_base64(b" " * MAX_RESTORE_BYTES)
    assert len(unpack_export(exact)) == MAX_RESTORE_BYTES
    error = rejected(
        "invalid_input", unpack_export, gzip_base64(b" " * (MAX_RESTORE_BYTES + 1))
    )
    assert error.key == "restore_too_large"
    assert error.placeholders == {"maximum": 64}


def test_unpack_export_inflates_in_bounded_chunks(monkeypatch) -> None:
    """A small payload cannot ask for more than the limit plus one chunk."""
    sizes: list[int] = []
    real = zlib.decompressobj

    class Watching:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            self._inner = real(*args, **kwargs)

        def decompress(self, data: bytes, max_length: int = 0) -> bytes:
            assert 0 < max_length <= 100
            chunk = self._inner.decompress(data, max_length)
            sizes.append(len(chunk))
            return chunk

        def __getattr__(self, name: str) -> Any:
            return getattr(self._inner, name)

    monkeypatch.setattr(inventory_module, "MAX_RESTORE_BYTES", 1000)
    monkeypatch.setattr(inventory_module, "RESTORE_CHUNK", 100)
    monkeypatch.setattr(inventory_module.zlib, "decompressobj", Watching)

    error = rejected("invalid_input", unpack_export, gzip_base64(b"0" * 1_000_000))

    assert error.key == "restore_too_large"
    assert max(sizes) <= 100 and sum(sizes) <= 1100


@pytest.mark.parametrize(
    "payload",
    [
        5,
        None,
        "",
        "not base64!",
        "abc",
        base64.b64encode(b"plain text").decode(),
        base64.b64encode(gzip.compress(b"{}")[:-6]).decode(),
        base64.b64encode(gzip.compress(b"{}") + b"junk").decode(),
        base64.b64encode(zlib.compress(b"{}")).decode(),
        base64.b64encode(gzip.compress(b"\xff\xfe")).decode(),
    ],
    ids=[
        "number",
        "null",
        "empty",
        "no base64",
        "bad padding",
        "no gzip",
        "truncated",
        "trailing data",
        "zlib not gzip",
        "not utf-8",
    ],
)
def test_unpack_export_bad_encoding(payload: Any) -> None:
    """Everything that is not base64 of a complete gzip text."""
    error = rejected("invalid_input", unpack_export, payload)

    assert error.key == "restore_bad_encoding"


# --- WebSocket ------------------------------------------------------------------------


async def test_rating_over_the_websocket(entry, connect, hass_storage) -> None:
    """Missing keeps, a number sets, null clears, a wrong one is refused."""
    panel = await connect()
    wine_id = await panel.add(quantity=3)
    booked = await panel.ok("adjust", wine_id=wine_id, delta=-1)
    entry_id = booked["consumption_id"]
    revision = booked["revision"]

    def update(**extra: Any):
        return panel.send(
            "consumption_update",
            revision=revision,
            entry_id=entry_id,
            reason="drunk",
            note=None,
            **extra,
        )

    first = await update(rating=4)
    assert first["success"]
    revision = first["result"]["revision"]
    assert stored(hass_storage)["consumption"][0]["rating"] == 4
    kept = await update()
    revision = kept["result"]["revision"]
    assert stored(hass_storage)["consumption"][0]["rating"] == 4
    history = await panel.ok("history")
    assert history["entries"][0]["rating"] == 4
    assert (await panel.ok("consumption"))["entries"][0]["rating"] == 4

    for rating in (0, 6, "3", True):
        response = await update(rating=rating)
        assert response["error"]["code"] == "invalid_input"
        assert response["error"]["translation_key"] == "invalid_integer"
        assert response["error"]["translation_placeholders"]["field"] == "rating"
    assert stored(hass_storage)["consumption"][0]["rating"] == 4

    cleared = await update(rating=None)
    assert cleared["success"]
    assert stored(hass_storage)["consumption"][0]["rating"] is None

    refused = await panel.send("adjust", wine_id=wine_id, delta=-1, rating=3)
    assert not refused["success"]
    assert (await panel.wine(wine_id))["quantity"] == 2


async def test_history_months_and_chips_over_the_websocket(
    hass: HomeAssistant, entry, connect, freezer
) -> None:
    """Local months in Home Assistant's time zone; chips ignore the reason."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    panel = await connect()
    wine_id = await panel.add(quantity=9)
    freezer.move_to("2026-12-31T23:30:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    freezer.move_to("2027-01-10T10:00:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-2, reason="gifted")

    result = await panel.ok("history", reason="gifted")

    assert result["years"] == [2027]
    assert result["months"] == [
        {
            "month": "2027-01",
            "bottles": 2,
            "by_reason": {"drunk": 0, "gifted": 2, "other": 0},
        }
    ]
    assert result["totals"]["bottles"] == 2
    assert result["totals"]["by_reason"]["drunk"]["bottles"] == 1
    paged = await panel.ok("history", limit=1)
    assert paged["months"][0]["bottles"] == 3
    assert paged["next"] is not None


async def test_history_csv_command(
    hass: HomeAssistant, entry, connect, freezer
) -> None:
    """Both languages, filters, local date, read permission, no paging keys."""
    await hass.config.async_set_time_zone("Europe/Berlin")
    panel = await connect()
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))
    wine_id = await panel.add(name="=Cmd", quantity=9, value_cents=250)
    # A read-only user may export; asked now, before the clock jumps.
    seen_by_reader = await reader.ok("history_csv", language="de")
    assert seen_by_reader["csv"].startswith("﻿Datum;Wein;")
    freezer.move_to("2026-12-31T23:30:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-1, note="a;b")
    freezer.move_to("2027-01-10T10:00:00+00:00")
    await panel.ok("adjust", wine_id=wine_id, delta=-2, reason="gifted")

    english = await panel.ok("history_csv")
    german = await panel.ok("history_csv", language="de-DE")
    odd = await panel.ok("history_csv", language="fr")
    only = await panel.ok("history_csv", language="en", reason="drunk", year=2027)

    assert set(english) == {"filename", "csv"}
    assert english["filename"] == "wine-history-2027-01-10.csv"
    assert english["csv"] == odd["csv"]
    table = rows(english["csv"], ",")
    assert [(r[0], r[1], r[6], r[7], r[8]) for r in table[1:]] == [
        ("2027-01-10", "'=Cmd", "2", "Gifted", "2.50"),
        ("2027-01-01", "'=Cmd", "1", "Drunk", "2.50"),
    ]
    assert rows(german["csv"], ";")[1][8] == "2,50"
    assert len(rows(only["csv"], ",")) == 2

    await panel.error("invalid_input", "history_csv", reason="spilled")
    await panel.error("invalid_input", "history_csv", year="2027")
    await panel.error("not_found", "history_csv", wine_id=str(uuid.uuid4()))
    for extra in ({"limit": 5}, {"before": "x"}):
        response = await panel.send("history_csv", **extra)
        assert not response["success"]


async def test_restore_with_json_gzip(entry, connect, hass_storage) -> None:
    """A compressed export replaces the stock like a plain one."""
    panel = await connect()
    wine_id = await panel.add(name="Packed", quantity=2)
    await panel.ok("adjust", wine_id=wine_id, delta=-1)
    exported = await panel.ok("export")
    await panel.add(name="Extra")
    before = stored(hass_storage)

    result = await panel.ok(
        "restore",
        revision=await panel.revision(),
        json_gzip=gzip_base64(exported["json"]),
        confirmed=True,
    )

    after = stored(hass_storage)
    assert result["revision"] == after["revision"]
    assert [w["name"] for w in after["wines"]] == ["Packed"]
    assert after["consumption"][0]["rating"] is None
    assert stored(hass_storage, "pre_restore")["wines"] == before["wines"]
    assert [w["name"] for w in (await panel.ok("list"))["wines"]] == ["Packed"]


async def test_restore_needs_exactly_one_payload(entry, connect, hass_storage) -> None:
    """Both, or neither, is ``restore_payload_required``."""
    panel = await connect()
    await panel.add()
    revision = await panel.revision()
    text = (await panel.ok("export"))["json"]

    for payload in (
        {"json": text, "json_gzip": gzip_base64(text)},
        {},
        {"json": None},
        {"json_gzip": None},
    ):
        error = await panel.error_response(
            "invalid_input", "restore", revision=revision, confirmed=True, **payload
        )
        assert error["translation_key"] == "restore_payload_required"
    assert await panel.revision() == revision
    assert "wine_inventory.pre_restore" not in hass_storage


async def test_restore_with_a_bad_or_too_large_payload(
    entry, connect, hass_storage
) -> None:
    """Nothing changes and no safety copy is written."""
    panel = await connect()
    await panel.add()
    revision = await panel.revision()

    bad = await panel.error_response(
        "invalid_input",
        "restore",
        revision=revision,
        confirmed=True,
        json_gzip="%%%",
    )
    big = await panel.error_response(
        "invalid_input",
        "restore",
        revision=revision,
        confirmed=True,
        json_gzip=gzip_base64(b" " * (MAX_RESTORE_BYTES + 1)),
    )
    content = await panel.error_response(
        "invalid_input",
        "restore",
        revision=revision,
        confirmed=True,
        json_gzip=gzip_base64("not json"),
    )

    assert bad["translation_key"] == "restore_bad_encoding"
    assert big["translation_key"] == "restore_too_large"
    assert big["translation_placeholders"] == {"maximum": 64}
    assert content["translation_key"] == "backup_not_json"
    assert await panel.revision() == revision
    assert "wine_inventory.pre_restore" not in hass_storage


async def test_restore_with_json_gzip_needs_the_same_permissions(
    hass: HomeAssistant, entry, connect
) -> None:
    """Only administrators restore, compressed or not."""
    panel = await connect()
    text = (await panel.ok("export"))["json"]
    user = await connect(await token_for(hass, GROUP_ID_USER))
    reader = await connect(await token_for(hass, GROUP_ID_READ_ONLY))

    for other in (user, reader):
        await other.error(
            "forbidden",
            "restore",
            revision=0,
            json_gzip=gzip_base64(text),
            confirmed=True,
        )
