import Alpine from 'https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/module.esm.js';
import chordData from './chords.js';
import scales from './scales.js';

/*
	Use uke()... to access the Alpine data in the browser console.
*/
function uke() {
	return Alpine.$data(document.querySelector('[x-data]'))
}

Alpine.data('data', () => ({
	/*
		User- and app settings go here.
	*/
	settings: {
		scale:'Major',
		// scale:'Minor',
		// scale:'Pentatonic',
		// scale:'Blues',
		// scale:'Dorian',
		key:'Bb',
		// Only string intervals similar to standard tuning are supported!
		// (these are copies of the tunings array)
		tuning: ['G','C','E','A'],
		// tuning: ['D','G','B','E'],
		dots: [5, 7, 10],
	},

	/*
		The scale's key, using its preferred notation.
		(i.e. Bb Major instead of A# Major)
	*/
	get scaleKey() {
		const key = this.settings.key;
		const scale = this.scales[this.settings.scale];

		if (key in scale) return key;

		const index = this.noteIndex(key);
		return Object.keys(scale).find(
			note => this.noteIndex(note) === index
		);
	},

	/*
		All note names in the current scale and key.
	*/
	get scaleNotes() {
		return this.scales[this.settings.scale][this.scaleKey]
	},

	/*
		All note indices in the current scale and key.
	*/
	get scaleIndices() {
		return this.scaleNotes.map(note => this.noteIndex(note));
	},

	/*
		The index of the given note in the current scale and key.
	*/
	noteIndex(note) {
		if (this.names.sharp.includes(note))
			return this.names.sharp.indexOf(note);

		if (this.names.flat.includes(note))
			return this.names.flat.indexOf(note);
	},

	/*
		Names for notes in the scale and key per string.
		(used for the fretboard rendering)
	*/
	get notesPerString() {
		return this.settings.tuning.map(openNote => {
			const first = this.noteIndex(openNote);
			const names = [];

			for (let fret = 0; fret <= 12; fret++) {
				const index = (first + fret) % 12;
				const scaleIndex = this.scaleIndices.indexOf(index);

				names.push(
					scaleIndex !== -1 ? this.scaleNotes[scaleIndex] : ''
				);
			}

			return names;
		});
	},

	/*
		Maps all supported chords to the current scale and key.
		(i.e. how they are related)
	*/
	mapAllChords() {
		const scaleIndices = this.scaleIndices;
		const roots = [...this.names.sharp, ...this.names.flat];

		return roots.map(root => {
			const rootIndex = this.noteIndex(root);

			return Object.entries(this.chordIntervals).map(([suffix, intervals]) => {
				const indices = intervals.map(i => (rootIndex + i) % 12);

				const outside = [...new Set(
					indices.filter(i => !scaleIndices.includes(i))
				)];

				return {
					name: root + suffix,
					root,
					type: suffix,
					category: !scaleIndices.includes(rootIndex)
						? 'chromatic'
						: outside.length === 0
							? 'diatonic'
							: 'altered',
					notes: indices.map(i => this.names.preferred[i]),
					outsideNotes: outside.map(i => this.names.preferred[i])
				};
			});
		}).flat();
	},

	/*
		Returns chords for the selected scale and key.
		(Diatonic chords for heptatonic scales,
			and suggested chords for Pentatonic and Blues.)
	*/
	get primaryChords() {
		const definitions =
			this.diatonicChords[this.settings.scale] ??
			this.suggestedChords[this.settings.scale];

		if (!definitions) return [];

		return definitions.flatMap((types, index) =>
			types.map(type => {
				const root = this.scaleNotes[index];

				return {
					name: root + type,
					root,
					type,
					degree: index + 1,
					shape: this.getChordShape(root, type)
				};
			})
		);
	},

	/*
		Returns a chord shape for the given root, type and tuning.
		Uses existing shapes and supports semitone transposition.
	*/
	getChordShape(root, type) {
		const tuningOffset = this.settings.tuning[0] === 'D' ? 5 : 0;

		const shapeRoot = this.names.preferred[
			(this.noteIndex(root) + tuningOffset) % 12
		];

		const shapeRef = this.chords[type]?.[shapeRoot]?.[0];
		if (!shapeRef) return null;

		const match = shapeRef.match(/^(.+?)(?:([+-])(\d+))?$/);
		if (!match) return null;

		const [, baseChord, direction, amount] = match;

		const shape = this.chordShapes[baseChord];
		if (!shape) return null;

		const offset = direction
			? Number(amount) * (direction === '+' ? 1 : -1)
			: 0;

		return shape.map(fret => fret < 0 ? -1 : fret + offset);
	},

	/*
		Checks whether a note belongs to the selected scale.
	*/
	isInScale(stringIndex, fret) {
		const note = this.getNoteAt(stringIndex, fret);

		return this.scaleNotes.includes(note);
	},

	/*
		Returns the note at a given string and fret.
		(uses the scale's spelling where available)
	*/
	getNoteAt(stringIndex, fret) {
		const openIndex = this.noteIndex(this.settings.tuning[stringIndex]);
		const index = (openIndex + fret) % 12;

		const scaleIndex = this.scaleIndices.indexOf(index);

		return scaleIndex !== -1
			? this.scaleNotes[scaleIndex]
			: this.names.preferred[index];
	},

	// Scale definitions are kept in a separate module.
	scales,

	...chordData,

	names: {
		preferred: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
		sharp:     ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
		flat:      ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'],
	},

	/*
		Supported ukulele tunings.
		(only shifted standard tuning is allowed)
	*/
	tunings: [['G','C','E','A'], ['D','G','B','E']],
}));

Alpine.start();