# ukulele
Ukulele chords and frets

## Development

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

`npm run build` creates the production app and offline precache; `npm run preview`
serves that build locally. The first visit must be online so the service worker can
cache the app for later offline use.

## App icons

The browser favicon and footer use `public/favicon-round.svg`. The PWA manifest uses it
as the standard scalable icon and `public/favicon-square.svg` as its maskable icon.
For broader install support, square 192×192 and 512×512 PNG icons can also be added.
