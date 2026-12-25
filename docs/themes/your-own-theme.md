[Docs](../README.md) › [Themes](README.md) › Make your own theme in YAML

# Make your own theme

Start from a Halcyon theme and change only what you want. Halcyon fills in the rest, in light and dark. This page does it in YAML. To do it with colour pickers and a live preview, use [the theme editor](theme-editor.md).

## Basic example

Add it to your themes, the same way as any Home Assistant theme:

```yaml
Halcyon Sunset:
  halcyon-extends: Modern        # any Halcyon theme, including one of your own
  halcyon-accent: "#ff7a59"      # applies in light and dark
  halcyon-round: "0.6"
  modes:
    light:
      halcyon-bg: "#fff4ee"      # light only
```

1. Name it "Halcyon " and something. Then it shows up in the theme menu after the eleven built-in themes, and Halcyon styles Home Assistant's pages with it.
2. Run **Reload themes** in Developer tools, now and after every edit.
3. Pick it from the theme menu.

Home Assistant's own colours that copy a setting, such as `primary-color` from the accent, follow your change.

## The main settings

Every Halcyon look comes from the same named settings, called tokens:

| Tokens | What they set |
| --- | --- |
| `halcyon-bg`, `halcyon-surface`, `halcyon-surface-2` | page, panels, tiles |
| `halcyon-text`, `halcyon-text-2`, `halcyon-muted`, `halcyon-strong` | text, from quietest to loudest |
| `halcyon-accent`, `halcyon-ink` | graphics and links, and text on them |
| `halcyon-on`, `halcyon-on-ink`, `halcyon-on-shadow` | things that are on: tiles, chips, main buttons |
| `halcyon-warn` | doors left open and other warnings |
| `halcyon-warn-text` | warning text; keep it at 4.5:1 or more against your surfaces |
| `halcyon-round`, `halcyon-line-width`, `halcyon-blur` | corner roundness, hairlines, glass |
| `halcyon-page` | the page behind the cards in the glass style, in place of the soft coloured light: any CSS background. It is drawn blurred |
| `halcyon-scrim-filter` | what happens to the page behind an open dialog in the glass style, for example `blur(14px)` (none by default) |
| `halcyon-pad`, `halcyon-gap` | space inside and between cards |
| `halcyon-font`, `halcyon-font-display`, `halcyon-label-case` | type |
| `halcyon-number-font`, `halcyon-number-weight` | every big number, on every card: temperatures, energy, readings |
| `halcyon-num-font`, `halcyon-num-weight`, `halcyon-num-spacing` | the big numbers on tiles only |
| `halcyon-zoom` | the size of everything on Halcyon's cards: `1.1` is 10% bigger |
| `halcyon-menu-text`, `halcyon-menu-icon` | the text and icons in Home Assistant's menu |
| `halcyon-weight-shift` | makes every font weight lighter or bolder, such as `-20` |
| `halcyon-less` | `on` hides the extra lines on tiles and in headers, as Minimal does |
| `halcyon-author` | your name, shown under the theme's name in the theme menu |

## Skies, photos, players and kinds of device

Ten of the eleven themes leave these out, and the cards then use their own colours (Porcelain sets most of them). Set one to change it. `look` on a card still wins.

| Tokens | What they set |
| --- | --- |
| `halcyon-shade` | the shade over photos, videos and skies that keeps the white text readable. A see-through colour, such as `rgba(13, 16, 22, 0.7)`, makes it lighter |
| `halcyon-sky-panel`, `halcyon-sky-line` | panels on a sky or photo, such as the forecast strip on the Weather card, and the line around them |
| `halcyon-sky-morning`, `-day`, `-evening`, `-night` | the drawn sky of the Weather and Welcome cards by the time of day: any CSS gradient |
| `halcyon-sky-cloud`, `-rain`, `-snow`, `-storm` | the same, by the weather |
| `halcyon-media-shade` | the same shade, only behind a player. Left out, it is `halcyon-shade` |
| `halcyon-sky-orb` | `none` hides the sun and the moon in drawn skies |
| `halcyon-weather-sun` | the sun icon |
| `halcyon-media-art` | the background of a player without a picture |
| `halcyon-media-blur` | how strong the blurred cover behind a player is, from `0` to `1` (`0.55` when left out) |
| `halcyon-button-shadow` | the shadow of the buttons on the Modes card, on or off, and of the chosen room on the Devices card |
| `halcyon-offline-line` | the line around a large tile whose device is offline. Left out, it is `halcyon-line` |
| `halcyon-control-shadow` | the shadow under round play and OK buttons |
| `halcyon-kind-climate`, `-fan`, `-vacuum`, `-media`, `-lock` | the tile of each kind of device while it's on |
| `halcyon-kind-ink` | the text on those tiles |
| `halcyon-lamp-colors` | `"on"` (quote it) gives a light that's on the lamp's own colour on the Room and Devices cards, and rooms a soft glow. See [Lights in their own colour](../cards/room.md#lights-in-their-own-colour) |

```yaml
Halcyon Dusk:
  halcyon-extends: Modern
  halcyon-sky-evening: "linear-gradient(165deg, #ff9a5a 0%, #a8456b 45%, #2c1f5c 100%)"
  halcyon-sky-panel: "rgba(30, 12, 40, 0.5)"
  halcyon-kind-climate: "#8a3b12"
```

The full list, with notes, is at the top of `halcyon.yaml`.

## Related

- [The theme editor](theme-editor.md): the same without YAML, with export and import
- [Style one card](card-style.md)
- [Contributing](../../CONTRIBUTING.md): adding a theme to Halcyon itself
