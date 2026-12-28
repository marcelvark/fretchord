import { matchesSelectedPitchClasses, pitchClass } from './chords.js';

/*
	Intervals in scales are fixed, but note names are not.

	Use the notation with the least amount of # or b symbols.
	When those are equal, choose Db, Eb, F#, Ab, or Bb as root.
*/
const scales = {
	'Major': {
		'C':  ['C',  'D',  'E',  'F',  'G',  'A',  'B' ],
		'Db': ['Db', 'Eb', 'F',  'Gb', 'Ab', 'Bb', 'C' ],
		'D':  ['D',  'E',  'F#', 'G',  'A',  'B',  'C#'],
		'Eb': ['Eb', 'F',  'G',  'Ab', 'Bb', 'C',  'D' ],
		'E':  ['E',  'F#', 'G#', 'A',  'B',  'C#', 'D#'],
		'F':  ['F',  'G',  'A',  'Bb', 'C',  'D',  'E' ],
		'Gb': ['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F' ],
		'G':  ['G',  'A',  'B',  'C',  'D',  'E',  'F#'],
		'Ab': ['Ab', 'Bb', 'C',  'Db', 'Eb', 'F',  'G' ],
		'A':  ['A',  'B',  'C#', 'D',  'E',  'F#', 'G#'],
		'Bb': ['Bb', 'C',  'D',  'Eb', 'F',  'G',  'A' ],
		'B':  ['B',  'C#', 'D#', 'E',  'F#', 'G#', 'A#']
	},

	'Minor': {
		'C':  ['C',  'D',  'Eb', 'F',  'G',  'Ab', 'Bb'],
		'C#': ['C#', 'D#', 'E',  'F#', 'G#', 'A',  'B' ],
		'D':  ['D',  'E',  'F',  'G',  'A',  'Bb', 'C' ],
		'Eb': ['Eb', 'F',  'Gb', 'Ab', 'Bb', 'Cb', 'Db'],
		'E':  ['E',  'F#', 'G',  'A',  'B',  'C',  'D' ],
		'F':  ['F',  'G',  'Ab', 'Bb', 'C',  'Db', 'Eb'],
		'F#': ['F#', 'G#', 'A',  'B',  'C#', 'D',  'E' ],
		'G':  ['G',  'A',  'Bb', 'C',  'D',  'Eb', 'F' ],
		'G#': ['G#', 'A#', 'B',  'C#', 'D#', 'E',  'F#'],
		'A':  ['A',  'B',  'C',  'D',  'E',  'F',  'G' ],
		'Bb': ['Bb', 'C',  'Db', 'Eb', 'F',  'Gb', 'Ab'],
		'B':  ['B',  'C#', 'D',  'E',  'F#', 'G',  'A' ]
	},

	'Harm. Min.': {
		'C':  ['C',  'D',  'Eb', 'F',  'G',  'Ab', 'B' ],
		'C#': ['C#', 'D#', 'E',  'F#', 'G#', 'A',  'B#'],
		'D':  ['D',  'E',  'F',  'G',  'A',  'Bb', 'C#'],
		'Eb': ['Eb', 'F',  'Gb', 'Ab', 'Bb', 'Cb', 'D' ],
		'E':  ['E',  'F#', 'G',  'A',  'B',  'C',  'D#'],
		'F':  ['F',  'G',  'Ab', 'Bb', 'C',  'Db', 'E' ],
		'F#': ['F#', 'G#', 'A',  'B',  'C#', 'D',  'E#'],
		'G':  ['G',  'A',  'Bb', 'C',  'D',  'Eb', 'F#'],
		'Ab': ['Ab', 'Bb', 'Cb', 'Db', 'Eb', 'Fb', 'G' ],
		'A':  ['A',  'B',  'C',  'D',  'E',  'F',  'G#'],
		'Bb': ['Bb', 'C',  'Db', 'Eb', 'F',  'Gb', 'A' ],
		'B':  ['B',  'C#', 'D',  'E',  'F#', 'G',  'A#']
	},

	'Mel. Min.': {
		'C':  ['C',  'D',  'Eb', 'F',  'G',  'A',  'B' ],
		'C#': ['C#', 'D#', 'E',  'F#', 'G#', 'A#', 'B#'],
		'D':  ['D',  'E',  'F',  'G',  'A',  'B',  'C#'],
		'Eb': ['Eb', 'F',  'Gb', 'Ab', 'Bb', 'C',  'D' ],
		'E':  ['E',  'F#', 'G',  'A',  'B',  'C#', 'D#'],
		'F':  ['F',  'G',  'Ab', 'Bb', 'C',  'D',  'E' ],
		'F#': ['F#', 'G#', 'A',  'B',  'C#', 'D#', 'E#'],
		'G':  ['G',  'A',  'Bb', 'C',  'D',  'E',  'F#'],
		'Ab': ['Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F',  'G' ],
		'A':  ['A',  'B',  'C',  'D',  'E',  'F#', 'G#'],
		'Bb': ['Bb', 'C',  'Db', 'Eb', 'F',  'G',  'A' ],
		'B':  ['B',  'C#', 'D',  'E',  'F#', 'G#', 'A#']
	},

	'Minor Pent.': {
		'C':  ['C',  'Eb', 'F',  'G',  'Bb'],
		'C#': ['C#', 'E',  'F#', 'G#', 'B' ],
		'D':  ['D',  'F',  'G',  'A',  'C' ],
		'Eb': ['Eb', 'Gb', 'Ab', 'Bb', 'Db'],
		'E':  ['E',  'G',  'A',  'B',  'D' ],
		'F':  ['F',  'Ab', 'Bb', 'C',  'Eb'],
		'F#': ['F#', 'A',  'B',  'C#', 'E' ],
		'G':  ['G',  'Bb', 'C',  'D',  'F' ],
		'G#': ['G#', 'B',  'C#', 'D#', 'F#'],
		'A':  ['A',  'C',  'D',  'E',  'G' ],
		'Bb': ['Bb', 'Db', 'Eb', 'F',  'Ab'],
		'B':  ['B',  'D',  'E',  'F#', 'A' ]
	},

	'Major Pent.': {
		'C':  ['C',  'D',  'E',  'G',  'A' ],
		'Db': ['Db', 'Eb', 'F',  'Ab', 'Bb'],
		'D':  ['D',  'E',  'F#', 'A',  'B' ],
		'Eb': ['Eb', 'F',  'G',  'Bb', 'C' ],
		'E':  ['E',  'F#', 'G#', 'B',  'C#'],
		'F':  ['F',  'G',  'A',  'C',  'D' ],
		'Gb': ['Gb', 'Ab', 'Bb', 'Db', 'Eb'],
		'G':  ['G',  'A',  'B',  'D',  'E' ],
		'Ab': ['Ab', 'Bb', 'C',  'Eb', 'F' ],
		'A':  ['A',  'B',  'C#', 'E',  'F#'],
		'Bb': ['Bb', 'C',  'D',  'F',  'G' ],
		'B':  ['B',  'C#', 'D#', 'F#', 'G#']
	},

	'Blues': {
		'C':  ['C',   'Eb',  'F',   'F#',  'G',   'Bb'],
		'C#': ['C#',  'E',   'F#',  'G',   'G#',  'B' ],
		'D':  ['D',   'F',   'G',   'G#',  'A',   'C' ],
		'Eb': ['Eb',  'Gb',  'Ab',  'A',   'Bb',  'Db'],
		'E':  ['E',   'G',   'A',   'A#',  'B',   'D' ],
		'F':  ['F',   'Ab',  'Bb',  'B',   'C',   'Eb'],
		'F#': ['F#',  'A',   'B',   'C',   'C#',  'E' ],
		'G':  ['G',   'Bb',  'C',   'C#',  'D',   'F' ],
		'Ab': ['Ab',  'Cb',  'Db',  'D',   'Eb',  'Gb'],
		'A':  ['A',   'C',   'D',   'D#',  'E',   'G' ],
		'Bb': ['Bb',  'Db',  'Eb',  'E',   'F',   'Ab'],
		'B':  ['B',   'D',   'E',   'F',   'F#',  'A' ]
	},

	'Dorian': {
		'C':  ['C',  'D',  'Eb', 'F',  'G',  'A',  'Bb'],
		'C#': ['C#', 'D#', 'E',  'F#', 'G#', 'A#', 'B' ],
		'D':  ['D',  'E',  'F',  'G',  'A',  'B',  'C' ],
		'Eb': ['Eb', 'F',  'Gb', 'Ab', 'Bb', 'C',  'Db'],
		'E':  ['E',  'F#', 'G',  'A',  'B',  'C#', 'D' ],
		'F':  ['F',  'G',  'Ab', 'Bb', 'C',  'D',  'Eb'],
		'F#': ['F#', 'G#', 'A',  'B',  'C#', 'D#', 'E' ],
		'G':  ['G',  'A',  'Bb', 'C',  'D',  'E',  'F' ],
		'Ab': ['Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F',  'Gb'],
		'A':  ['A',  'B',  'C',  'D',  'E',  'F#', 'G' ],
		'Bb': ['Bb', 'C',  'Db', 'Eb', 'F',  'G',  'Ab'],
		'B':  ['B',  'C#', 'D',  'E',  'F#', 'G#', 'A' ]
	},

	'Mixolydian': {
		'C':  ['C',  'D',  'E',  'F',  'G',  'A',  'Bb'],
		'Db': ['Db', 'Eb', 'F',  'Gb', 'Ab', 'Bb', 'Cb'],
		'D':  ['D',  'E',  'F#', 'G',  'A',  'B',  'C' ],
		'Eb': ['Eb', 'F',  'G',  'Ab', 'Bb', 'C',  'Db'],
		'E':  ['E',  'F#', 'G#', 'A',  'B',  'C#', 'D' ],
		'F':  ['F',  'G',  'A',  'Bb', 'C',  'D',  'Eb'],
		'Gb': ['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'Fb'],
		'G':  ['G',  'A',  'B',  'C',  'D',  'E',  'F' ],
		'Ab': ['Ab', 'Bb', 'C',  'Db', 'Eb', 'F',  'Gb'],
		'A':  ['A',  'B',  'C#', 'D',  'E',  'F#', 'G' ],
		'Bb': ['Bb', 'C',  'D',  'Eb', 'F',  'G',  'Ab'],
		'B':  ['B',  'C#', 'D#', 'E',  'F#', 'G#', 'A' ]
	},

	'Lydian': {
		'C':  ['C',  'D',  'E',  'F#', 'G',  'A',  'B' ],
		'Db': ['Db', 'Eb', 'F',  'G',  'Ab', 'Bb', 'C' ],
		'D':  ['D',  'E',  'F#', 'G#', 'A',  'B',  'C#'],
		'Eb': ['Eb', 'F',  'G',  'A',  'Bb', 'C',  'D' ],
		'E':  ['E',  'F#', 'G#', 'A#', 'B',  'C#', 'D#'],
		'F':  ['F',  'G',  'A',  'B',  'C',  'D',  'E' ],
		'Gb': ['Gb', 'Ab', 'Bb', 'C',  'Db', 'Eb', 'F' ],
		'G':  ['G',  'A',  'B',  'C#', 'D',  'E',  'F#'],
		'Ab': ['Ab', 'Bb', 'C',  'D',  'Eb', 'F',  'G' ],
		'A':  ['A',  'B',  'C#', 'D#', 'E',  'F#', 'G#'],
		'Bb': ['Bb', 'C',  'D',  'E',  'F',  'G',  'A' ],
		'B':  ['B',  'C#', 'D#', 'E#', 'F#', 'G#', 'A#']
	},

	'Phrygian': {
		'C':  ['C',  'Db', 'Eb', 'F',  'G',  'Ab', 'Bb'],
		'C#': ['C#', 'D',  'E',  'F#', 'G#', 'A',  'B' ],
		'D':  ['D',  'Eb', 'F',  'G',  'A',  'Bb', 'C' ],
		'Eb': ['Eb', 'Fb', 'Gb', 'Ab', 'Bb', 'Cb', 'Db'],
		'E':  ['E',  'F',  'G',  'A',  'B',  'C',  'D' ],
		'F':  ['F',  'Gb', 'Ab', 'Bb', 'C',  'Db', 'Eb'],
		'F#': ['F#', 'G',  'A',  'B',  'C#', 'D',  'E' ],
		'G':  ['G',  'Ab', 'Bb', 'C',  'D',  'Eb', 'F' ],
		'G#': ['G#', 'A',  'B',  'C#', 'D#', 'E',  'F#'],
		'A':  ['A',  'Bb', 'C',  'D',  'E',  'F',  'G' ],
		'Bb': ['Bb', 'Cb', 'Db', 'Eb', 'F',  'Gb', 'Ab'],
		'B':  ['B',  'C',  'D',  'E',  'F#', 'G',  'A' ]
	}
};

export default scales;

export function scalesShareNotes(first, second) {
	const pitches = new Set(first.map(pitchClass));
	const otherPitches = new Set(second.map(pitchClass));
	return pitches.size === otherPitches.size &&
		[...pitches].every(pitch => otherPitches.has(pitch));
}

export function findMatchingScales(selectedPitchClasses) {
	const selected = new Set(selectedPitchClasses);
	if (selected.size < 3) return [];

	return Object.entries(scales).flatMap(([scale, keys]) =>
		Object.entries(keys).flatMap(([key, notes]) =>
			matchesSelectedPitchClasses(notes.map(pitchClass), selected)
				? [{ key, scale, notes }]
				: []
		)
	);
}

export const scaleChordSuggestions = {
	'Minor Pent.': [
		['m', 'm7', 'm11', 'madd9'],
		['', '6', 'maj7', 'add9'],
		['m', 'm7', 'm11', 'sus2', 'sus4'],
		['m', '', '7', '7b9'],
		['', '6', 'add9', '7']
	],
	'Major Pent.': [
		['', 'maj7', '6', 'add9', 'maj9', 'sus2', '5'],
		['m', 'm7', 'm11', 'sus2', 'sus4'],
		['m', 'm7', 'm11'],
		['', '7', '9', '13', '7sus2', '7sus4', '5'],
		['m', 'm7', 'm9', 'm11', 'madd9']
	],
	'Blues': [
		['7', '9', '13', '7#9', '7b9', '7b5', '7b9#5'],
		['', '6', 'add9', 'sus2'],
		['7', '9', '13', '7#9', '7b5', '7b9#5', '7sus2', '7sus4'],
		['dim', 'dim7'],
		['7', '9', '13', '7#9', '7b9', '7b5', '7b9#5'],
		['', '7', '9', '13']
	]
};
