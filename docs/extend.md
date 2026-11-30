---
icon: lucide/plus
---

# Add a scale or chord

You can add scales and chord types by editing data, without changing the app itself.

## Add a scale

This example adds the melodic minor scale.

### 1. Add the notes

Add the scale to `scales.js`. Here are the first two of its twelve keys:

```js
'Melodic Minor': {
	'C':  ['C',  'D',  'Eb', 'F',  'G',  'A',  'B' ],
	'C#': ['C#', 'D#', 'E',  'F#', 'G#', 'A#', 'B#'],
	// and the other ten keys
},
```

- **Add all twelve keys.** The app keeps the selected key when you switch scales, so a missing key causes an error.
- **Start each list with its key**, and keep the notes in order.
- **Choose the key name that needs the fewest sharps or flats.** When two names need equally many, use Db, Eb, F#, Ab or Bb.
- **Avoid double sharps and flats.** The app does not know names such as `F##` and stops with an error at startup. Choose the other name of the key instead: Ab rather than G# in this example.

### 2. Add the chords

In `chords.js`, add the same scale name to `diatonicChords` when all chord notes belong to the scale, or else to `suggestedChords`:

```js
'Melodic Minor': [
	['m'],
	['m'],
	['+'],
	[''],
	[''],
	['dim'],
	['dim']
],
```

There is one list for each note of the scale, in the same order. A list can contain several chord types, and `''` means major. Use only types that exist in `chordIntervals`. A scale without chords shows its notes, but an empty chord list.

### 3. Check it

Start the app with `npm run dev`, choose the scale and look at a few keys. The scale appears in the settings by itself.

## Add a chord type

This example adds the `7sus4` chord.

### 1. Add the intervals

Add the type to `chordIntervals` in `chords.js`. The numbers count the frets from the root, which is always 0:

```js
'7sus4': [0, 5, 7, 10], // dominant 7th suspended 4th
```

The [chord finder](usage.md#find-a-chord) now includes the type for all twelve roots.

### 2. Draw the diagrams

Add a block to the text in `chordDiagrams`, as explained in [Chord diagrams](chord-diagrams.md). Here are the first three of its twelve roots:

```text
C7sus4  Db7sus4 D7sus4
oo..    ....    ....
..oo    oo..    ....
....    ..oo    oo..
....    ....    ..oo
....    ....    ....
....    ....    ....
....    ....    ....
```

- **Draw all twelve roots**, with the names C, Db, D, Eb, E, F, F#, G, Ab, A, Bb and B. Other names are not found. A chord without a shape shows an empty diagram.
- **Stay within fret 5.** Positions above it are not visible in the diagram.
- **Leave at least two spaces between diagrams**, and a blank line between blocks.

### 3. Check the shapes

Save this script outside the project as `check-chords.mjs`. It compares the shapes of one type with its intervals:

```js
import { pathToFileURL } from 'node:url';

const type = process.argv[2];
const file = pathToFileURL(`${process.cwd()}/chords.js`);
const { chords, chordIntervals } = (await import(file)).default;
const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const strings = [7, 0, 4, 9]; // G, C, E, A

roots.forEach((root, index) => {
	const shape = chords[root + type]?.[0];
	if (!shape) return console.log(`${root}${type}: no shape`);

	const expected = chordIntervals[type].map(i => (index + i) % 12);
	const played = shape.flatMap((fret, s) => fret < 0 ? [] : [(strings[s] + fret) % 12]);
	const ok = played.every(n => expected.includes(n)) && expected.every(n => played.includes(n));
	const visible = Math.max(...shape) <= 5;

	console.log(`${root}${type}: ${shape.join(' ')} ${ok ? 'ok' : 'WRONG'}${visible ? '' : ', above fret 5'}`);
});
```

Run it from the project folder, with the type you added:

```sh
node /path/to/check-chords.mjs 7sus4
```

In the output, `-1` is a string without a marked position. The script reports a shape that leaves out a note of the chord as wrong. That can be a deliberate choice, for example for chords with five notes.

### 4. Use it in a scale

To show the type in the chord list as well, add it to a scale in `diatonicChords` or `suggestedChords`.

## Update the documentation

Add a new scale to [Scales](scales.md) and [Usage](usage.md), and a new chord type to [Chord names](chord-names.md). The number of scales is also mentioned on the homepage and in the README.
