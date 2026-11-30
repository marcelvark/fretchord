---
icon: lucide/map
---

# Roadmap

These features are planned or suggested, but not available yet. Unless stated otherwise, the order says nothing about priority, and plans may change.

## Local storage

- **Remember settings:** keep the selected scale, key and tuning after a reload.
- **Basis for other features:** pinned chords, preferred shapes and saved arrangements also need to be stored on your device.

## Playback

- **Play chords:** hear how a chord sounds.
- **Play scales:** hear the notes of a scale.
- **Metronome:** keep time while you play.

## Chords

- **Pin chords:** pin the chords you have settled on, so they appear first in the list.
- **Preferred shapes:** save the shapes you prefer for chords.

## Arrangements

- **Save arrangements:** save an arrangement of chords to use again later. This does not depend on sound or recording.

## Recording an accompaniment

- **Record:** make a simple chord accompaniment, with strums and their timing.
- **Chord keyboard:** a separate screen with all chord diagrams. Tap a diagram to hear the chord while you record.
- **Play back:** play the recording and improvise a melody over it.

## Help in the app

- **Help link:** open this documentation from the settings.
- **Offline help:** a short explanation in the app itself, for when you are offline.
- **Help per screen:** links to the right part of the documentation, for example from the chord finder.

## Android and iOS apps

- **App stores:** an idea for later is to package the app with [Capacitor](https://capacitorjs.com), so it can be published in the Android and iOS stores.

## Project structure

These are suggestions for developers, and do not change how the app works. Each step can be done separately, in this order.

1. **Chord test:** check every chord shape against the intervals of its chord, in `tests/`.
2. **Source folder:** move the app code to `src/`, with the chords and scales in `src/data/`. `index.html` stays in the root, where Vite expects it.
3. **Music logic:** move the music logic from `main.js` to `src/music/`, as functions that can be tested without a browser.
4. **Chord data:** split `chords.js` into the diagrams, the intervals and the chords for each scale in `src/data/`, and move the diagram parser to `src/music/`. The data stays in JavaScript, so it can contain comments and be used in tests.

Other suggestions:

- **Hosting configuration:** record the Netlify settings in `netlify.toml`.
- **Clean up:** remove unused code and packages, and keep one copy of the round icon.
- **Later:** add `src/audio/` and `src/storage/` when playback and local storage are built, and `android/` and `ios/` for Capacitor.

## Already available

- **Highlight chord notes:** [show the notes of a selected chord](usage.md#show-a-chord-on-the-fretboard) on the fretboard.
