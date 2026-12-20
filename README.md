# fx

A glossary of visual and motion effects. Each page has a live demo with sliders, advice on when the effect looks good and when it doesn't, and the physics or maths behind it.

Live at [fx.yanisneverlies.com](https://fx.yanisneverlies.com).

## Run it

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```sh
npx serve .
```

## What's where

| Path | What it holds |
|---|---|
| `index.html` | The home page. The `E` array in its script lists every effect. |
| `<slug>.html` | One effect, with its demo code inline. |
| `fx.css`, `fx-page.js` | Styles and behaviour shared by the effect pages. |
| `styles.css`, `fonts/` | Base styles and fonts, copied from yanisneverlies.com. |
| `previews/` | A short loop (`.mp4`) and a still (`.jpg`) for each card on the home page. |
| `vendor/katex/` | [KaTeX](https://katex.org), which renders the formulas. |

## Add an effect

1. Copy an existing page to `<slug>.html` and replace its demo and text.
2. Record its loop to `previews/<slug>.mp4` and a still to `previews/<slug>.jpg`.
3. Add an entry with that slug to the `E` array in `index.html`.
4. Optional: add reference code to its Copy prompt. Put a `<script type="text/plain" id="fx-take" data-file="name.html" data-note="One line on what it is">` after `</main>` with a standalone file inside. `{{knob}}` becomes that slider's current value (`{{knob:f}}` keeps a decimal point for GLSL), and the knob rows need `row.dataset.knob = k.id`. Write `</script>` as `<\/script>`. Every page has Copy prompt without this step. With it, the page also gets a Code tab and the prompt carries the code.

## Licence

MIT. See `LICENSE`.
