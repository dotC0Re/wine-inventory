"""Hand label photos to an AI Task as attachments (B.7, spike S-1).

Way a of spike S-1, see `docs/spike-s1.md`. Each image gets a random,
unguessable identifier under the integration's own media source
(`media_source.py`), which knows it only inside the `async with` block.

`ai_task` resolves a media source to a file path (`PlayMedia.path`) that the AI
provider reads. That path points to an anonymous in-memory file (`memfd`)
through `/proc/self/fd`, so the photo never touches the disk. Hosts without
`memfd` (not Linux) get a private temporary file instead, deleted when the
block ends.

After a timeout or another abnormal end the AI provider may still be reading
in an executor thread that cannot be stopped. A closed descriptor number can
be handed out again, so the in-memory files stay open for ``LINGER_SECONDS``
more and are closed then, in the event loop; the photo is not written to disk
even then (F-149).
"""

from __future__ import annotations

import mimetypes
import os
import secrets
import tempfile
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager, suppress
from dataclasses import dataclass
from pathlib import Path

from homeassistant.core import HomeAssistant
from homeassistant.util.hass_dict import HassKey

from .capture import Image
from .const import DOMAIN

_PROC_FD = Path("/proc/self/fd")
# How long in-memory files outlive a block that ended abnormally (F-149); more
# than the longest wait for a provider, so that its thread is done.
LINGER_SECONDS = 180.0


@dataclass(frozen=True)
class ServedImage:
    """An image the media source serves while its block runs."""

    mime_type: str
    path: Path


# Identifier -> image; filled only while an `image_attachments` block runs.
DATA_SERVED_IMAGES: HassKey[dict[str, ServedImage]] = HassKey(f"{DOMAIN}_images")


def _memfd_supported() -> bool:
    """Return whether in-memory files can be read back through a path."""
    return hasattr(os, "memfd_create") and _PROC_FD.is_dir()


def _write_all(fd: int, data: bytes) -> None:
    """Write all bytes, also when the system writes only a part at a time."""
    view = memoryview(data)
    while view:
        view = view[os.write(fd, view) :]


def _in_memory_file(data: bytes) -> tuple[Path, Callable[[], None]]:
    """Put the image into an anonymous in-memory file and return its path.

    ``MFD_CLOEXEC`` keeps the descriptor out of child processes. The path
    ``/proc/self/fd/<n>`` is valid only while the descriptor stays open, which
    is why closing it is the discard.
    """
    fd = os.memfd_create(f"{DOMAIN}_image", os.MFD_CLOEXEC)
    try:
        _write_all(fd, data)
    except BaseException:
        os.close(fd)
        raise
    return _PROC_FD / str(fd), lambda: os.close(fd)


def _temporary_file(data: bytes, mime_type: str) -> tuple[Path, Callable[[], None]]:
    """Put the image into a private temporary file and return its path.

    The fallback for hosts without ``memfd``. ``mkstemp`` creates the file
    readable by the owner only. It is deleted when the block ends, even on an
    abnormal end: a path on disk needs no descriptor to stay valid, so there is
    no reuse problem and no need to wait.
    """
    suffix = mimetypes.guess_extension(mime_type, strict=False) or ""
    fd, name = tempfile.mkstemp(prefix=f"{DOMAIN}_", suffix=suffix)
    path = Path(name)
    try:
        _write_all(fd, data)
    except BaseException:
        os.close(fd)
        path.unlink(missing_ok=True)
        raise
    os.close(fd)
    return path, lambda: path.unlink(missing_ok=True)


def _hold(image: Image) -> tuple[Path, Callable[[], None]]:
    """Make the image readable through a path; return it and how to discard it."""
    if _memfd_supported():
        return _in_memory_file(image.data)
    return _temporary_file(image.data, image.mime_type)


@asynccontextmanager
async def image_attachments(
    hass: HomeAssistant, images: list[Image]
) -> AsyncIterator[list[dict[str, str]]]:
    """Yield `attachments` for one `ai_task.generate_data` call.

    Each item is `{"media_content_id": ..., "media_content_type": ...}`. The images
    are reachable only inside the `async with` block and discarded afterwards,
    also on errors.

    The identifier is the only capability: 256 random bits, valid only while
    the block runs, and the media source has no HTTP view and no browse list
    (``media_source.py``). Photos are therefore never reachable by a guess,
    by another user or after the call.
    """
    served = hass.data.setdefault(DATA_SERVED_IMAGES, {})
    identifiers: list[str] = []
    discards: list[Callable[[], None]] = []
    normal = False
    try:
        attachments: list[dict[str, str]] = []
        for image in images:
            # Small, in-memory work (or one short write on hosts without memfd);
            # done here so that a cancellation cannot leave a file behind.
            path, discard = _hold(image)
            discards.append(discard)
            identifier = secrets.token_urlsafe(32)
            served[identifier] = ServedImage(image.mime_type, path)
            identifiers.append(identifier)
            attachments.append(
                {
                    "media_content_id": f"media-source://{DOMAIN}/{identifier}",
                    "media_content_type": image.mime_type,
                }
            )
        yield attachments
        normal = True
    finally:
        # Unpublish the identifiers first, at once and in every case: nothing
        # can open the image through the media source from here on.
        for identifier in identifiers:
            served.pop(identifier, None)
        # ``normal`` is False on an error and on cancellation (a timeout): the
        # provider's executor thread may still hold the path, and a closed
        # descriptor number can be reused by another file, so closing now could
        # make it read the wrong data. Close later (F-149).
        if not normal and _memfd_supported():
            hass.loop.call_later(LINGER_SECONDS, _discard_all, discards)
        else:
            _discard_all(discards)


def _discard_all(discards: list[Callable[[], None]]) -> None:
    for discard in discards:
        with suppress(OSError):
            discard()
