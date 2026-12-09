"""The shared contract cases, run against the real server.

The same files under ``tests/fixtures/contract/`` run against the stand-in
server of the panel (``frontend/test/contract.test.js``), so that a store test
cannot pass against a stand-in that answers differently from the server.

A case file is ``{"steps": [...]}`` and starts on an empty stock. A step has
``send`` (the command without the ``wine_inventory/`` prefix as ``type``),
optional ``bind`` (name to a path in the answer, kept for later steps) and
``expect`` (``result`` or ``error``, matched as a subset). A string ``${name}``,
``${name+1}`` or ``${name-1}`` is replaced by a bound value; ``revision`` is
always the revision of the last answer. Expected strings ``<uuid>``,
``<timestamp>``, ``<int>``, ``<number>``, ``<bool>``, ``<string>``, ``<list>``
and ``<any>`` match a kind of value. ``expect.result_contains`` maps keys of the
result to lists of substrings that the text under that key must contain, for
answers like a CSV file, whose dates change.
A step with ``event`` also waits for that event of a subscription.
"""

import asyncio
import json
import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

import pytest

CASES = sorted((Path(__file__).parent / "fixtures" / "contract").glob("*.json"))
REFERENCE = re.compile(r"\$\{(\w+)(?:([+-])(\d+))?\}")


def resolve(value: Any, names: dict[str, Any]) -> Any:
    """Replace ``${name}`` references in a request or an expectation."""
    if isinstance(value, list):
        return [resolve(item, names) for item in value]
    if isinstance(value, dict):
        return {key: resolve(item, names) for key, item in value.items()}
    if not isinstance(value, str):
        return value

    def lookup(match: re.Match[str]) -> Any:
        found = names[match.group(1)]
        if match.group(2):
            found += int(match.group(3)) * (1 if match.group(2) == "+" else -1)
        return found

    whole = REFERENCE.fullmatch(value)
    if whole:
        return lookup(whole)
    return REFERENCE.sub(lambda match: str(lookup(match)), value)


def is_uuid(value: Any) -> bool:
    """Whether this is a version 4 UUID."""
    try:
        return isinstance(value, str) and uuid.UUID(value).version == 4
    except ValueError:
        return False


def is_timestamp(value: Any) -> bool:
    """Whether this is an ISO 8601 date and time."""
    try:
        return isinstance(value, str) and datetime.fromisoformat(value) is not None
    except ValueError:
        return False


PLACEHOLDERS = {
    "<uuid>": is_uuid,
    "<timestamp>": is_timestamp,
    "<int>": lambda value: isinstance(value, int) and not isinstance(value, bool),
    "<number>": lambda value: (
        isinstance(value, int | float) and not isinstance(value, bool)
    ),
    "<bool>": lambda value: isinstance(value, bool),
    "<string>": lambda value: isinstance(value, str),
    "<list>": lambda value: isinstance(value, list),
    "<any>": lambda value: True,
}


def mismatch(expected: Any, actual: Any, path: str = "") -> str | None:
    """Return where the answer differs from the expectation, as a subset."""
    if isinstance(expected, str) and expected in PLACEHOLDERS:
        ok = PLACEHOLDERS[expected](actual)
        return None if ok else f"{path}: {actual!r} is not {expected}"
    if isinstance(expected, dict):
        if not isinstance(actual, dict):
            return f"{path}: {actual!r} is not an object"
        for key, item in expected.items():
            if key not in actual:
                return f"{path}.{key}: missing"
            if found := mismatch(item, actual[key], f"{path}.{key}"):
                return found
        return None
    if isinstance(expected, list):
        if not isinstance(actual, list) or len(actual) != len(expected):
            return f"{path}: {actual!r} is not a list of {len(expected)}"
        for index, item in enumerate(expected):
            if found := mismatch(item, actual[index], f"{path}[{index}]"):
                return found
        return None
    # JSON has one number type: 4 and 4.0 are the same answer.
    if expected != actual or isinstance(expected, bool) != isinstance(actual, bool):
        return f"{path}: {actual!r} != {expected!r}"
    return None


def dig(answer: Any, path: str) -> Any:
    """Follow ``a.b.0.c`` through objects and lists."""
    for part in path.split("."):
        answer = answer[int(part)] if isinstance(answer, list) else answer[part]
    return answer


@pytest.mark.parametrize("case", CASES, ids=[path.stem for path in CASES])
async def test_server_answers_as_the_contract_says(entry, connect, case: Path) -> None:
    """Every step of the case file gets the expected result or error."""
    socket = (await connect()).websocket
    names: dict[str, Any] = {}
    steps = json.loads(case.read_text(encoding="utf-8"))["steps"]
    for number, step in enumerate(steps, 1):
        request = resolve(step["send"], names)
        command = request.pop("type")
        await socket.send_json(
            {"id": number, "type": f"wine_inventory/{command}", **request}
        )
        answer = None
        events: list[dict[str, Any]] = []
        while answer is None or ("event" in step and not events):
            message = await asyncio.wait_for(socket.receive_json(), 5)
            if message["type"] == "event":
                events.append(message["event"])
            else:
                assert message["id"] == number, message
                answer = message
        where = f"{case.stem} step {number} ({command}): {answer}"
        expect = step.get("expect", {})
        if "error" in expect:
            assert not answer["success"], where
            actual = {
                "code": answer["error"]["code"],
                "translation_key": answer["error"].get("translation_key"),
                "translation_placeholders": answer["error"].get(
                    "translation_placeholders"
                ),
            }
            found = mismatch(resolve(expect["error"], names), actual)
            assert found is None, f"{found}\n{where}"
        else:
            assert answer["success"], where
            if "result" in expect:
                found = mismatch(resolve(expect["result"], names), answer["result"])
                assert found is None, f"{found}\n{where}"
            for key, parts in expect.get("result_contains", {}).items():
                for part in parts:
                    text = answer["result"][key]
                    assert part in text, f"{key} lacks {part!r}\n{where}"
            result = answer["result"]
            if isinstance(result, dict) and isinstance(result.get("revision"), int):
                names["revision"] = result["revision"]
        if "event" in step:
            found = mismatch(resolve(step["event"], names), events[0])
            assert found is None, f"{found}\n{where}"
        for name, path in step.get("bind", {}).items():
            names[name] = dig(answer["result"], path)
