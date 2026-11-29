---
icon: lucide/grid-3x3
---

# Chord diagrams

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
example reads 0-0-0-3. Some diagrams contain an `x`; the app ignores it, like a `.`.

Diagrams in the same block are separated by at least two spaces, and blocks by a blank
line. The app shows the first diagram for each chord name, up to fret 5.

Shapes are written for G-C-E-A and transposed for D-G-B-E, so a new tuning must keep the
same intervals between its strings. `getChordShape()` in `main.js` currently handles only
these two tunings.
