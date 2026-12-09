"""Media source that hands label photos to an AI Task (B.7, spike S-1).

It serves only the images of a running `image_attachments` block (see
`attachments.py`), under random identifiers and as a path for `ai_task`. There
is nothing to browse and no URL to play.

This is not a general media provider and must stay without an HTTP view: the
photos are private, and the random identifier plus the short life of the entry
are the whole access control. Storing the photos is out of scope (E-04).
"""

from __future__ import annotations

from homeassistant.components.media_player import BrowseError, MediaClass
from homeassistant.components.media_source import (
    BrowseMediaSource,
    MediaSource,
    MediaSourceItem,
    PlayMedia,
    Unresolvable,
)
from homeassistant.core import HomeAssistant

from .attachments import DATA_SERVED_IMAGES
from .const import DOMAIN, NAME


async def async_get_media_source(hass: HomeAssistant) -> MediaSource:
    """Set up the media source."""
    return WineInventoryMediaSource(hass)


class WineInventoryMediaSource(MediaSource):
    """Serve photos held in memory for the duration of one AI Task call."""

    name = NAME

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the media source."""
        super().__init__(DOMAIN)
        self.hass = hass

    async def async_resolve_media(self, item: MediaSourceItem) -> PlayMedia:
        """Resolve an identifier to the path of the image.

        Only `ai_task` needs this; media players get nothing.

        A missing identifier and a request for a media player are refused the
        same way, so an unknown identifier cannot be told from an expired one.
        """
        served = self.hass.data.get(DATA_SERVED_IMAGES, {}).get(item.identifier)
        if served is None or item.target_media_player is not None:
            raise Unresolvable("The image is no longer available")
        # There is no HTTP view: the URL is only a label, the content is reachable
        # through `path` inside Home Assistant alone.
        return PlayMedia(f"media-source://{DOMAIN}", served.mime_type, path=served.path)

    async def async_browse_media(self, item: MediaSourceItem) -> BrowseMediaSource:
        """Show an empty folder; the images are never listed."""
        if item.identifier:
            raise BrowseError("The images of Wine Inventory cannot be browsed")
        return BrowseMediaSource(
            domain=DOMAIN,
            identifier=None,
            media_class=MediaClass.DIRECTORY,
            media_content_type="",
            title=NAME,
            can_play=False,
            can_expand=True,
            children_media_class=MediaClass.IMAGE,
            children=[],
        )
