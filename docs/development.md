---
icon: lucide/code
---

# Development

## Run the app

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

| Command | Result |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production app and offline precache in `dist/` |
| `npm run preview` | Serves that build locally |

## Project structure

The app is built with [Alpine.js](https://alpinejs.dev),
[Web Awesome](https://webawesome.com) and [Vite](https://vite.dev). It has no backend.

| File | Contents |
| --- | --- |
| `index.html` | Page markup and Alpine templates |
| `main.js` | App state, interaction and music logic |
| `chords.js` | Chord diagrams, chord intervals and the chords for each scale |
| `scales.js` | Note names for each scale and key |
| `styles.css` | Layout and styling |
| `vite.config.js` | Build and PWA configuration |

To inspect the app's current state, call `uke()` in the browser console.

## App icons

The browser favicon and footer use `public/favicon-round.svg`. The PWA manifest uses it
as the standard scalable icon and `public/favicon-square.svg` as its maskable icon.
For broader install support, square 192×192 and 512×512 PNG icons can also be added.

## Documentation

This site is built with [Zensical](https://zensical.org) from the Markdown files in `docs/`.
With [uv](https://docs.astral.sh/uv/) installed, preview it with:

```sh
uvx zensical@0.1.4 serve
```

Every push to `main` publishes the site to GitHub Pages.
