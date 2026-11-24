/*
	Intervals in scales are fixed, but note names are not.

	Use the notation with the least amount of # or b symbols.
	When those are equal, choose Db, Eb, F#, Ab, or Bb as root.
*/
export default {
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

	// 'Major Pent.': [],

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

	// 'Mixolydian': [],
	// 'Lydian': [],
	// 'Phrygian': [],
	// 'Harm. Minor': [],
};
