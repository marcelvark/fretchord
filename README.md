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

### Listening to notes

Press and hold a key or scale pill to hear its scale, or a chord diagram to hear
its displayed fingering strummed. Release to stop playback; a short tap still
selects the item. On a keyboard, focus an item and hold P to play it. Chord
playback uses re-entrant G4–C4–E4–A4 tuning.

### Chord shape viewer

With the development server running, open `/sandbox/chords.html` to inspect and
cycle through standard-tuning shapes up to fret 12. The viewer shows shapes that
fit within six rows; a number beside the first row indicates its fret, with
open and muted strings also shown there.
Copy the JSON selection into `chordIndices` in `chords.js`; use Load to restore
an edited selection and Reset to return to the indices in that file. Enharmonic
spellings are selected separately. The app uses the same shapes and the same
layout rules (`diagram.js`); the viewer renders them as ASCII and the app as SVG.

## App icons

The browser favicon and PWA manifest use `public/favicon.svg` as the standard scalable
icon. For broader install support, square 192×192 and 512×512 PNG icons can also be added.
