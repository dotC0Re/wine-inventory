# Brand images

The sources of the images in `custom_components/wine_inventory/brand/`, which
Home Assistant shows for the integration (since HA 2026.3 from the integration's
own folder) and the Marketplace shows from the latest release.

| Source | Images | Use |
|:--|:--|:--|
| `icon.svg` | `icon.png` (256 × 256), `icon@2x.png` (512 × 512) | light backgrounds |
| `dark_icon.svg` | `dark_icon.png`, `dark_icon@2x.png` | dark backgrounds |
| `logo.svg` | `logo.png` (938 × 256), `logo@2x.png` (1876 × 512) | light backgrounds |
| `dark_logo.svg` | `dark_logo.png`, `dark_logo@2x.png` | dark backgrounds |

The mark is a cellar arch with racks and a bottle; the wordmark is outlined
into paths, so no font is needed to render it. Colours: `#301923` (lines and
text) and `#990D35`/`#AA344E` (bottle) on light backgrounds; `#F5EEEA` and
`#ED7893`/`#D96580` on dark ones.

The `viewBox` of every source is trimmed to what is drawn (square for the
icons), as the rules of
[home-assistant/brands](https://github.com/home-assistant/brands#image-specification)
ask. To make the PNGs, render each source at the sizes above with a browser
engine on a transparent background (for example headless Chrome with
`--default-background-color=00000000 --window-size=W,H --screenshot`) and save
them with lossless compression.
