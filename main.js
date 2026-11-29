import Alpine from 'alpinejs';
import { icon } from '@fortawesome/fontawesome-svg-core';
import { faGuitar } from '@fortawesome/free-solid-svg-icons';
import chordData from './chords.js';
import packageJson from './package.json';
import scales from './scales.js';
import '@awesome.me/webawesome/dist/styles/webawesome.css';
import '@awesome.me/webawesome/dist/components/button/button.js';
import '@awesome.me/webawesome/dist/components/drawer/drawer.js';
import '@awesome.me/webawesome/dist/components/select/select.js';
import '@fontsource-variable/space-grotesk';

const noteIndices = {
	'C':   0, 'B#':  0,
	'C#':  1, 'Db':  1,
	'D':   2,
	'D#':  3, 'Eb':  3,
	'E':   4, 'Fb':  4,
	'E#':  5, 'F':   5,
	'F#':  6, 'Gb':  6,
	'G':   7,
	'G#':  8, 'Ab':  8,
	'A':   9,
	'A#': 10, 'Bb': 10,
	'B':  11, 'Cb': 11,
};

const fretDoubleTapDuration = 500;

const missingScaleNotes = [...new Set(
	Object.values(scales).flatMap(scale =>
		Object.entries(scale).flatMap(([root, notes]) => [root, ...notes])
	).filter(note => !Object.hasOwn(noteIndices, note))
)];

if (missingScaleNotes.length) {
	throw new Error(`Missing pitch-class indices for scale notes: ${missingScaleNotes.join(', ')}`);
}

/*
	Use uke() to inspect a plain snapshot of the Alpine data in the console.
	Methods are omitted by JSON serialization.
*/
window.uke = () => JSON.parse(JSON.stringify(
	Alpine.$data(document.querySelector('[x-data]'))
));

Alpine.data('data', () => ({
	appVersion: packageJson.version,
	selectedChord: null,
	chordSelectionLevel: 0,
	chordFinderFrets: null,
	lastFretTap: null,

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

	get availableScales() {
		return Object.keys(this.scales);
	},

	get availableKeys() {
		return Object.keys(this.scales[this.settings.scale]);
	},

	get tuningIndex() {
		return String(this.tunings.findIndex(tuning =>
			tuning.length === this.settings.tuning.length &&
			tuning.every((note, index) => note === this.settings.tuning[index])
		));
	},

	get selectedChordIndex() {
		return this.primaryChords.findIndex(chord => chord.name === this.selectedChord);
	},

	get isChordFinderActive() {
		return this.chordFinderFrets !== null;
	},

	get selectedFretPitchClasses() {
		if (!this.chordFinderFrets) return [];

		return [...new Set(this.chordFinderFrets.flatMap((fret, stringIndex) =>
			fret === null
				? []
				: [(this.noteIndex(this.settings.tuning[stringIndex]) + fret) % 12]
		))];
	},

	get selectedChordPitchClasses() {
		const chord = this.primaryChords.find(chord => chord.name === this.selectedChord);

		if (!chord) return [];

		const rootIndex = this.noteIndex(chord.root);
		return this.chordIntervals[chord.type].map(interval =>
			(rootIndex + interval) % 12
		);
	},

	get selectedChordShape() {
		return this.primaryChords.find(chord => chord.name === this.selectedChord)?.shape ?? null;
	},

	isInSelectedChord(stringIndex, fret) {
		if (this.chordSelectionLevel === 1) {
			return this.selectedChordShape?.[stringIndex] === fret;
		}

		if (this.chordSelectionLevel !== 2) return false;

		const pitchClass = this.noteIndex(this.getNoteAt(stringIndex, fret));
		return this.selectedChordPitchClasses.includes(pitchClass);
	},

	selectChord(chord) {
		this.lastFretTap = null;
		this.selectedChord = chord.name;
		this.chordSelectionLevel = 1;
		this.vibrate(25);
	},

	toggleChord(chord) {
		if (this.selectedChord !== chord.name) {
			this.selectChord(chord);
		} else if (this.chordSelectionLevel === 1) {
			this.chordSelectionLevel = 2;
			this.vibrate(25);
		} else {
			this.selectedChord = null;
			this.chordSelectionLevel = 0;
			this.vibrate(25);
		}
	},

	getFretNoteClasses(stringIndex, fret) {
		const inScale = this.isInScale(stringIndex, fret);

		return {
			'in-scale': inScale,
			'out-of-scale': !inScale,
			'finder-selected': this.chordFinderFrets?.[stringIndex] === fret,
			'in-chord': this.isInSelectedChord(stringIndex, fret)
		};
	},

	selectFret(stringIndex, fret) {
		this.selectedChord = null;
		this.chordSelectionLevel = 0;

		const selectedFrets = this.chordFinderFrets
			? [...this.chordFinderFrets]
			: Array(this.settings.tuning.length).fill(null);

		selectedFrets[stringIndex] = fret;
		this.chordFinderFrets = selectedFrets;
		this.vibrate(25);
	},

	handleFretPointerDown(stringIndex, fret, event) {
		if (!event.isPrimary || event.button !== 0) return;

		event.preventDefault();
		const now = Date.now();

		if (
			this.lastFretTap?.stringIndex === stringIndex &&
			this.lastFretTap.fret === fret &&
			now - this.lastFretTap.time < fretDoubleTapDuration
		) {
			this.exitChordFinder();
			return;
		}

		this.lastFretTap = { stringIndex, fret, time: now };
		this.selectFret(stringIndex, fret);
	},

	vibrate(duration) {
		if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
			navigator.vibrate(duration);
		}
	},

	exitChordFinder() {
		this.chordFinderFrets = null;
		this.lastFretTap = null;
		this.selectedChord = null;
		this.chordSelectionLevel = 0;
		this.vibrate(25);
	},

	handleChordKeydown(event, chordName) {
		const chords = this.primaryChords;
		const currentIndex = chords.findIndex(chord => chord.name === chordName);
		let nextIndex;

		switch (event.key) {
			case ' ':
			case 'Enter':
				event.preventDefault();
				this.toggleChord(chords[currentIndex]);
				return;
			case 'ArrowDown':
			case 'ArrowRight':
				nextIndex = (currentIndex + 1) % chords.length;
				break;
			case 'ArrowUp':
			case 'ArrowLeft':
				nextIndex = (currentIndex - 1 + chords.length) % chords.length;
				break;
			case 'Home':
				nextIndex = 0;
				break;
			case 'End':
				nextIndex = chords.length - 1;
				break;
			default:
				return;
		}

		event.preventDefault();
		this.selectChord(chords[nextIndex]);
		event.currentTarget.parentElement
			.querySelectorAll('[role="radio"]')[nextIndex]
			.focus();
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
		return noteIndices[note];
	},

	/*
		Labels are shown for scale notes; chromatic frets remain blank.
	*/
	get notesPerString() {
		return this.settings.tuning.map(openNote => {
			const first = this.noteIndex(openNote);
			const names = [];

			for (let fret = 0; fret <= 12; fret++) {
				const index = (first + fret) % 12;
				const scaleIndex = this.scaleIndices.indexOf(index);

				names.push(scaleIndex !== -1 ? this.scaleNotes[scaleIndex] : '');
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
		if (this.isChordFinderActive) {
			return this.findChordsForSelectedNotes();
		}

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

	findChordsForSelectedNotes() {
		const selectedPitchClasses = this.selectedFretPitchClasses;
		if (!selectedPitchClasses.length) return [];

		const selectedPitchClassSet = new Set(selectedPitchClasses);
		const scalePitchClassSet = new Set(this.scaleIndices);
		const scaleChordDefinitions =
			this.diatonicChords[this.settings.scale] ??
			this.suggestedChords[this.settings.scale] ??
			[];
		const scaleChordKeys = new Set(scaleChordDefinitions.flatMap((types, index) =>
			types.map(type => `${this.noteIndex(this.scaleNotes[index])}:${type}`)
		));

		const rankedChords = this.names.preferred.flatMap(root =>
			Object.entries(this.chordIntervals).flatMap(([type, intervals]) => {
				const rootIndex = this.noteIndex(root);
				const chordPitchClasses = [...new Set(intervals.map(interval =>
					(rootIndex + interval) % 12
				))];

				if (!selectedPitchClasses.every(pitchClass =>
					chordPitchClasses.includes(pitchClass)
				)) {
					return [];
				}

				return [{
					chord: {
						name: root + type,
						root,
						type,
						shape: this.getChordShape(root, type)
					},
					additionalTones: chordPitchClasses.length - selectedPitchClasses.length,
					inScale: scaleChordKeys.has(`${rootIndex}:${type}`),
					additionalChromaticTones: chordPitchClasses.filter(pitchClass =>
						!scalePitchClassSet.has(pitchClass) &&
						!selectedPitchClassSet.has(pitchClass)
					).length
				}];
			})
		);

		return rankedChords
			.sort((a, b) =>
				a.additionalTones - b.additionalTones ||
				Number(b.inScale) - Number(a.inScale) ||
				a.additionalChromaticTones - b.additionalChromaticTones
			)
			.map(({ chord }) => chord);
	},

	/*
		Returns the first voicing for the given chord and tuning.
	*/
	getChordShape(root, type) {
		const tuningOffset = this.settings.tuning[0] === 'D' ? 5 : 0;

		const chordRoot = this.names.preferred[
			(this.noteIndex(root) + tuningOffset) % 12
		];

		return this.chords[chordRoot + type]?.[0] ?? null;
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
		(only shifted standard tuning intervals are allowed)
	*/
	tunings: [['G','C','E','A'], ['D','G','B','E']],
}));

Alpine.start();