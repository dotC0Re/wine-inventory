"""Label photos as AI Task attachments (B.7, B.8.3, spike S-1)."""

import asyncio
import os
import tempfile
from pathlib import Path

import pytest
from homeassistant.components.media_player import BrowseError
from homeassistant.components.media_source import (
    Unresolvable,
    async_browse_media,
    async_resolve_media,
)
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.wine_inventory import attachments
from custom_components.wine_inventory.attachments import (
    DATA_SERVED_IMAGES,
    Image,
    image_attachments,
)

FRONT = Image("image/jpeg", b"\xff\xd8\xff\xe0front label" + bytes(range(256)) * 64)
BACK = Image("image/png", b"\x89PNG\r\n\x1a\nback label")
PREFIX = "media-source://wine_inventory/"


async def read(hass: HomeAssistant, attachment: dict[str, str]) -> bytes:
    """Resolve an attachment the way `ai_task` does and read the file."""
    media = await async_resolve_media(hass, attachment["media_content_id"], None)
    assert media.path is not None
    assert media.mime_type == attachment["media_content_type"]
    return await hass.async_add_executor_job(media.path.read_bytes)


async def assert_unreachable(hass: HomeAssistant, listed: list[dict[str, str]]) -> None:
    """The media source no longer resolves the block's identifiers."""
    assert not hass.data[DATA_SERVED_IMAGES]
    for attachment in listed:
        with pytest.raises(Unresolvable):
            await async_resolve_media(hass, attachment["media_content_id"], None)


async def assert_gone(
    hass: HomeAssistant, listed: list[dict[str, str]], paths: list[Path]
) -> None:
    """Nothing of the block can be reached any more."""
    await assert_unreachable(hass, listed)
    assert not any(still_held(path) for path in paths)


async def assert_lingers_then_gone(
    hass: HomeAssistant,
    monkeypatch: pytest.MonkeyPatch,
    listed: list[dict[str, str]],
    paths: list[Path],
) -> None:
    """After an abnormal end the in-memory files stay open for a while (F-149)."""
    await assert_unreachable(hass, listed)
    assert all(still_held(path) for path in paths)
    await asyncio.sleep(0.3)
    assert not any(still_held(path) for path in paths)


def still_held(path: Path) -> bool:
    """Return whether the in-memory or temporary file still exists."""
    if path.parent != Path("/proc/self/fd"):
        return path.exists()
    # A closed descriptor number may be reused, but not for our in-memory file.
    try:
        return os.readlink(path).startswith("/memfd:wine_inventory_image")
    except OSError:
        return False


def served_paths(hass: HomeAssistant) -> list[Path]:
    """Return the paths behind the images currently served."""
    return [served.path for served in hass.data[DATA_SERVED_IMAGES].values()]


async def test_images_are_reachable_inside_the_block(
    hass: HomeAssistant, entry: MockConfigEntry
) -> None:
    """Front and back label resolve to their bytes and type."""
    async with image_attachments(hass, [FRONT, BACK]) as listed:
        assert [a["media_content_type"] for a in listed] == ["image/jpeg", "image/png"]
        assert all(a["media_content_id"].startswith(PREFIX) for a in listed)
        assert await read(hass, listed[0]) == FRONT.data
        assert await read(hass, listed[1]) == BACK.data
        # Read twice, as a provider may check and then read.
        assert await read(hass, listed[0]) == FRONT.data


async def test_images_are_gone_after_the_block(
    hass: HomeAssistant, entry: MockConfigEntry
) -> None:
    """Afterwards the identifiers no longer resolve and the files are closed."""
    async with image_attachments(hass, [FRONT, BACK]) as listed:
        paths = served_paths(hass)
    await assert_gone(hass, listed, paths)


async def test_images_are_gone_after_an_error(
    hass: HomeAssistant, entry: MockConfigEntry, monkeypatch: pytest.MonkeyPatch
) -> None:
    """An error inside the block passes through and still discards the images."""
    monkeypatch.setattr(attachments, "LINGER_SECONDS", 0.1)
    with pytest.raises(RuntimeError, match="AI failed"):
        async with image_attachments(hass, [FRONT, BACK]) as listed:
            paths = served_paths(hass)
            raise RuntimeError("AI failed")
    if attachments._memfd_supported():
        await assert_lingers_then_gone(hass, monkeypatch, listed, paths)
    else:
        await assert_gone(hass, listed, paths)


async def test_images_are_gone_after_a_cancellation(
    hass: HomeAssistant, entry: MockConfigEntry, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A timeout or a closed connection cancels the call; the images go too.

    The descriptor numbers stay taken for a while, because a provider thread
    may still read them (F-149).
    """
    monkeypatch.setattr(attachments, "LINGER_SECONDS", 0.1)
    entered = asyncio.Event()
    seen: dict[str, object] = {}

    async def call() -> None:
        async with image_attachments(hass, [FRONT, BACK]) as listed:
            seen["listed"] = listed
            seen["paths"] = served_paths(hass)
            entered.set()
            await asyncio.sleep(3600)

    task = hass.async_create_task(call())
    await entered.wait()
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    if attachments._memfd_supported():
        await assert_lingers_then_gone(hass, monkeypatch, seen["listed"], seen["paths"])
    else:
        await assert_gone(hass, seen["listed"], seen["paths"])


async def test_identifiers_are_random(
    hass: HomeAssistant, entry: MockConfigEntry
) -> None:
    """Each image gets a new, long identifier, also for the same bytes."""
    identifiers = []
    for _ in range(5):
        async with image_attachments(hass, [FRONT, FRONT]) as listed:
            identifiers += [a["media_content_id"].removeprefix(PREFIX) for a in listed]
    assert len(set(identifiers)) == len(identifiers)
    # 32 random bytes, URL-safe base64.
    assert all(len(identifier) >= 43 for identifier in identifiers)


async def test_nothing_is_written_to_disk(
    hass: HomeAssistant,
    entry: MockConfigEntry,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Way a: the images live in memory only."""

    def no_files(*args, **kwargs):
        raise AssertionError("A file was written")

    monkeypatch.setattr(tempfile, "mkstemp", no_files)
    before = set(Path(tempfile.gettempdir()).iterdir())
    async with image_attachments(hass, [FRONT, BACK]) as listed:
        assert all(path.parent == Path("/proc/self/fd") for path in served_paths(hass))
        assert await read(hass, listed[0]) == FRONT.data
        assert set(Path(tempfile.gettempdir()).iterdir()) == before


async def test_temporary_file_without_memfd(
    hass: HomeAssistant,
    entry: MockConfigEntry,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Hosts without memfd use a temporary file, deleted afterwards."""
    monkeypatch.setattr(attachments, "_memfd_supported", lambda: False)
    with pytest.raises(RuntimeError):
        async with image_attachments(hass, [FRONT, BACK]) as listed:
            paths = served_paths(hass)
            assert [path.suffix for path in paths] == [".jpg", ".png"]
            assert all(path.is_file() for path in paths)
            assert await read(hass, listed[1]) == BACK.data
            raise RuntimeError
    assert not any(path.exists() for path in paths)
    await assert_gone(hass, listed, paths)


async def test_media_players_and_browsing_get_nothing(
    hass: HomeAssistant, entry: MockConfigEntry
) -> None:
    """Only `ai_task` resolves the images; the media browser shows an empty folder."""
    async with image_attachments(hass, [FRONT]) as listed:
        media_content_id = listed[0]["media_content_id"]
        with pytest.raises(Unresolvable):
            await async_resolve_media(hass, media_content_id, "media_player.kitchen")
        with pytest.raises(BrowseError):
            await async_browse_media(hass, media_content_id)
        folder = await async_browse_media(hass, "media-source://wine_inventory")
        assert folder.children == []
    with pytest.raises(Unresolvable):
        await async_resolve_media(hass, f"{PREFIX}unknown", None)
