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

The supplied `public/favicon.svg` is used as the browser favicon and scalable PWA icon.
For broader install support, add square 192×192 and 512×512 PNG icons; a maskable
512×512 PNG is recommended for Android.
