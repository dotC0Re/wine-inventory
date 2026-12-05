"""Hand label photos to an AI Task as attachments (B.7, spike S-1).

Placeholder until spike S-1 settles the way; the interface is fixed in B.8.3.
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass

from homeassistant.core import HomeAssistant


@dataclass(frozen=True)
class Image:
    """One decoded photo from the panel, held in memory only."""

    mime_type: str
    data: bytes


@asynccontextmanager
async def image_attachments(
    hass: HomeAssistant, images: list[Image]
) -> AsyncIterator[list[dict[str, str]]]:
    """Yield `attachments` for one `ai_task.generate_data` call.

    Each item is `{"media_content_id": ..., "media_content_type": ...}`. The images
    are reachable only inside the `async with` block and discarded afterwards,
    also on errors.
    """
    raise NotImplementedError("Spike S-1 has not settled the way yet.")
    yield []  # pragma: no cover
