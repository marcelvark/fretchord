# Fretchord

![Fretchord banner: the logo next to a ukulele fretboard showing an F chord](docs/banner.svg)

Ukulele chords and frets: pick a scale, key and tuning, and see which notes and chords
belong to it. Fretchord is a web app that can be installed on your phone and used offline.

## Features

- A fretboard from the open strings to fret 12, showing the notes of the selected scale.
- Nine scales in all twelve keys: Major, Minor, Minor Pentatonic, Major Pentatonic, Blues,
  Dorian, Mixolydian, Lydian and Phrygian.
- Chord diagrams for the selected scale: diatonic chords for the seven-note scales, and
  suggested chords for the pentatonic and blues scales.
- A chord finder that lists the chords containing the notes you select.
- Two tunings: G-C-E-A and D-G-B-E.

## Usage

- **Change scale, key or tuning:** tap the button above the chord diagrams. Settings are
  not saved, so reloading restores the defaults.
- **Show a chord on the fretboard:** tap its diagram to see that fingering. Tap again to
  see all its notes on the fretboard, and a third time to clear the selection.
- **Find a chord:** tap frets on the fretboard, at most one per string. Chords that contain
  all selected notes appear, with those that add the fewest extra notes first. Double-tap
  a fret to leave the chord finder.

The chord list also works with the keyboard: use the arrow keys, Home and End to select a
chord, and Enter or Space to step through its views.

## Development

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

`npm run build` creates the production app and offline precache; `npm run preview`
serves that build locally. The first visit must be online so the service worker can
cache the app for later offline use.

### Project structure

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

### Chord diagrams

Chords are drawn as text in `chords.js`. For example, C major:

```text
C
ooo.
....
....
...o
....
....
....
```

Each column is a string (G, C, E, A) and each row a fret, starting with the open strings.
An `o` marks the position to play; a string without an `o` has no marked position. The
example reads 0-0-0-3.

Diagrams in the same block are separated by at least two spaces, and blocks by a blank
line. The app shows the first diagram for each chord name, up to fret 5.

Shapes are written for G-C-E-A and transposed for D-G-B-E, so a new tuning must keep the
same intervals between its strings. `getChordShape()` in `main.js` currently handles only
these two tunings.

## App icons

The browser favicon and footer use `public/favicon-round.svg`. The PWA manifest uses it
as the standard scalable icon and `public/favicon-square.svg` as its maskable icon.
For broader install support, square 192×192 and 512×512 PNG icons can also be added.
