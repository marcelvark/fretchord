import Alpine from 'alpinejs';
import { icon } from '@fortawesome/fontawesome-svg-core';
import {
	faCircleHalfStroke, faCircleInfo, faCircleQuestion, faCompass, faEllipsisVertical, faGrip, faGuitar,
	faHand, faHandPointRight, faKeyboard, faList, faMagnifyingGlass, faMinus, faPlus, faSquareCheck, faTrash,
	faVolume, faXmark
} from '@fortawesome/free-solid-svg-icons';
import { chordIndices, chordTypes, filterChordsByCategory, finderChordMatchRank, generateChordShapes, matchesSelectedPitchClasses, mergeScaleChords } from './chords.js';
import { addChordToMychords, chordId, loadMychords, moveChordInMychords, MYCHORDS_STORAGE_KEY, normalizeMychordsIds, parseChordId, removeChordFromMychords, saveMychords } from './mychords.js';
import { chordDragMethods } from './chord-drag.js';
import { renderSvg } from './diagram.js';
import scales, { findMatchingScales, scaleChordSuggestions, scalesShareNotes } from './scales.js';
import { chordPitches, scalePitches } from './audio-notes.js';
import { tunings, tuningNotes } from './tunings.js';
import { playChord, playScale, stopAudio, unlockAudio } from './audio.js';
import { isPortraitLayout, watchPwaDisplayMode } from './pwa.js';
import { dismissAllHelpDialogs, helpDialogForToolbar, loadDismissedHelpDialogs, resetDismissedHelpDialogs, saveDismissedHelpDialogs } from './help-dialogs.js';
import '@fontsource-variable/encode-sans/wght.css';
import '@fontsource/encode-sans-condensed/latin-500.css';
import '@awesome.me/webawesome/dist/styles/webawesome.css';
import '@awesome.me/webawesome/dist/components/badge/badge.js';
import '@awesome.me/webawesome/dist/components/button/button.js';
import '@awesome.me/webawesome/dist/components/dialog/dialog.js';
import '@awesome.me/webawesome/dist/components/icon/icon.js';
import '@awesome.me/webawesome/dist/components/radio/radio.js';
import '@awesome.me/webawesome/dist/components/radio-group/radio-group.js';

const SHOW_WELCOME_ON_LOCALHOST = false;
const displayMode = watchPwaDisplayMode(window, SHOW_WELCOME_ON_LOCALHOST);

const noteIndices = {
	C: 0, 'B#': 0,
	'C#': 1, Db: 1,
	D: 2,
	'D#': 3, Eb: 3,
	E: 4, Fb: 4,
	'E#': 5, F: 5,
	'F#': 6, Gb: 6,
	G: 7,
	'G#': 8, Ab: 8,
	A: 9,
	'A#': 10, Bb: 10,
	B: 11, Cb: 11
};

const keysStartingFromA = scale => Object.keys(scale).sort((a, b) =>
	(noteIndices[a] - noteIndices.A + 12) % 12 -
	(noteIndices[b] - noteIndices.A + 12) % 12
);

const chordRootNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const allChordTypes = Object.values(chordTypes).flat();
const chordTypesByExtension = new Map(allChordTypes.map(chordType => [chordType.extension, chordType]));
const generatedShapes = new Map();
const iconSrc = definition => `data:image/svg+xml,${encodeURIComponent(icon(definition, { attributes: { xmlns: 'http://www.w3.org/2000/svg' } }).html.join(''))}`;
const icons = {
	list: iconSrc(faList),
	magnifyingGlass: iconSrc(faMagnifyingGlass),
	ellipsisVertical: iconSrc(faEllipsisVertical),
	grip: iconSrc(faGrip),
	circleHalfStroke: iconSrc(faCircleHalfStroke),
	xmark: iconSrc(faXmark),
	circleInfo: iconSrc(faCircleInfo),
	circleQuestion: iconSrc(faCircleQuestion),
	hand: iconSrc(faHand),
	handPointRight: iconSrc(faHandPointRight),
	keyboard: iconSrc(faKeyboard),
	squareCheck: iconSrc(faSquareCheck),
	compass: iconSrc(faCompass),
	guitar: iconSrc(faGuitar),
	sound: iconSrc(faVolume),
	minus: iconSrc(faMinus),
	plus: iconSrc(faPlus),
	trash: iconSrc(faTrash)
};
const portraitMode = window.matchMedia('(orientation: portrait)');
const mychordsErrors = {
	unreadable: 'My chords could not be read from browser storage. Your saved chords have not been changed.',
	damaged: 'The saved My chords are damaged. Use the trash button in My chords to reset them.'
};
const tuningOptions = [
	{ value: 'gCEA', label: 'Standard' },
	{ value: 'aDF#B', label: 'D-Tuning' },
	{ value: 'DGBE', label: 'Baritone' }
];
let previewRequest = 0;

Alpine.data('data', () => {
	let chordListKey;
	let chordList;

	return {
	toolbar: 'explore',
	chordToolbarOpen: false,
	returnToolbar: 'explore',
	returnChordToolbarOpen: false,
	finderReturnToolbar: 'explore',
	comparisonReturnToolbar: 'explore',
	tuningReturnToolbar: 'home',
	tuningReturnChordToolbarOpen: false,
	isPortrait: isPortraitLayout(window, portraitMode.matches),
	soundMuted: false,
	fretboardVisible: true,
	mychordsIds: [],
	mychordsError: null,
	draggedChord: null,
	dragTarget: null,
	touchChordDrag: null,
	pointerChordDrag: null,
	suppressChordClick: false,
	icons,
	settings: {
		scale: 'Major',
		key: 'C',
		dots: [5, 7, 10],
		theme: 'default',
		leftHanded: false,
		stringVariation: true,
	},
	comparison: { key: 'Bb', scale: 'Major' },
	comparisonInitialized: false,
	selectedCategory: 'Basic',
	selectedTuning: 'gCEA',
	tuningOptions,
	selectedFinder: 'Chords',
	finderCMajor: false,
	selectedChord: null,
	selectedChordMode: null,
	comparisonSelectedChord: null,
	chordSelectionLevel: 0,
	selectedFrets: [null, null, null, null],
	selectedScaleFrets: [[], [], [], []],
	selectedFinderScale: null,
	finderChords: [],
	scales,
	tunings,
	chordTypes,
	chordIndices,
	scaleChordSuggestions,

	init() {
		this.readMychords();
		this.$watch('toolbar', (toolbar, previousToolbar) => {
			if (helpDialogForToolbar(toolbar) !== helpDialogForToolbar(previousToolbar)) {
				this.showHelpDialog(toolbar);
			}
		});
		this.$nextTick(() => this.showHelpDialog(this.toolbar));
		this.onOrientationChange = () => {
			this.isPortrait = isPortraitLayout(window, portraitMode.matches);
			if (this.isPortrait) {
				this.chordToolbarOpen = false;
				this.returnChordToolbarOpen = false;
				this.tuningReturnChordToolbarOpen = false;
			}
		};
		portraitMode.addEventListener('change', this.onOrientationChange);
		displayMode.addEventListener('change', this.onOrientationChange);
		this.onStorageChange = ({ key }) => {
			// A null key means that all storage was cleared.
			if (key === MYCHORDS_STORAGE_KEY || key === null) this.readMychords();
		};
		window.addEventListener('storage', this.onStorageChange);
	},

	destroy() {
		portraitMode.removeEventListener('change', this.onOrientationChange);
		displayMode.removeEventListener('change', this.onOrientationChange);
		window.removeEventListener('storage', this.onStorageChange);
		this.cancelChordTouch();
		this.finishChordPointer();
	},

	showHelpDialog(toolbar) {
		const dialog = helpDialogForToolbar(toolbar);
		if (!dialog) return;
		try {
			if (loadDismissedHelpDialogs(window.localStorage).has(dialog)) return;
		} catch (error) {
			console.error('Unable to load how-to dialog dismissals:', error);
		}
		this.$refs[dialog].open = true;
	},

	dismissHelpDialog(dialog) {
		try {
			const dismissed = loadDismissedHelpDialogs(window.localStorage);
			dismissed.add(dialog);
			saveDismissedHelpDialogs(window.localStorage, dismissed);
		} catch (error) {
			console.error('Unable to save how-to dialog dismissal:', error);
			window.alert('Unable to save the how-to dialog dismissal.');
		}
	},

	resetHelpDialogs() {
		try {
			resetDismissedHelpDialogs(window.localStorage);
		} catch (error) {
			console.error('Unable to reset how-to dialogs:', error);
			window.alert('Unable to reset how-to dialogs.');
		}
	},

	dismissAllHelpDialogs() {
		try {
			dismissAllHelpDialogs(window.localStorage);
		} catch (error) {
			console.error('Unable to dismiss how-to dialogs:', error);
			window.alert('Unable to dismiss how-to dialogs.');
		}
	},

	openMychords() {
		this.returnToolbar = this.toolbar;
		this.returnChordToolbarOpen = this.chordToolbarOpen;
		this.chordToolbarOpen = false;
		this.toolbar = 'mychords';
		if (this.mychordsError) this.readMychords();
	},

	closeMychords() {
		this.toolbar = this.returnToolbar;
		this.chordToolbarOpen = !this.isPortrait && this.returnChordToolbarOpen;
	},

	openKeySelection() {
		this.toolbar = 'keys';
	},

	openFinder() {
		this.finderReturnToolbar = this.toolbar;
		this.toolbar = 'chordfinder';
	},

	openTuning() {
		if (this.toolbar === 'tunings') return;
		this.tuningReturnToolbar = this.toolbar;
		this.tuningReturnChordToolbarOpen = this.chordToolbarOpen;
		this.chordToolbarOpen = false;
		this.toolbar = 'tunings';
	},

	closeTuning() {
		this.toolbar = this.tuningReturnToolbar;
		this.chordToolbarOpen = !this.isPortrait && this.tuningReturnChordToolbarOpen;
	},

	mychordsId(chord) {
		return chordId(chord);
	},

	get mychordsErrorMessage() {
		return mychordsErrors[this.mychordsError] ?? '';
	},

	get mychordsCount() {
		return this.mychordsError ? '!' : this.mychordsIds.length;
	},

	get mychordsButtonLabel() {
		const count = this.mychordsIds.length;
		return `Open My chords (${this.mychordsError ? 'unavailable' : `${count} ${count === 1 ? 'chord' : 'chords'}`})`;
	},

	readMychords() {
		try {
			this.mychordsIds = loadMychords(window.localStorage);
			this.mychordsError = null;
		} catch (error) {
			console.error('Unable to load My chords from local storage:', error);
			this.mychordsError = error instanceof SyntaxError ? 'damaged' : 'unreadable';
		}
		return !this.mychordsError;
	},

	// Deferred so that the dialog does not interrupt a drop that is still being handled.
	alertMychords(message) {
		setTimeout(() => window.alert(message));
	},

	// Changes must start from the stored list, which another tab may have updated.
	canChangeMychords() {
		if (this.readMychords()) return true;
		this.alertMychords(this.mychordsErrorMessage);
		return false;
	},

	saveMychordsIds(ids) {
		const normalizedIds = normalizeMychordsIds(ids);
		try {
			saveMychords(window.localStorage, normalizedIds);
		} catch (error) {
			console.error('Unable to save My chords to local storage:', error);
			this.alertMychords('Unable to save My chords. Your change has not been kept.');
			return;
		}
		this.mychordsIds = normalizedIds;
		this.mychordsError = null;
	},

	addMychordsChord(chord) {
		if (!this.canChangeMychords()) return;
		const updatedIds = addChordToMychords(this.mychordsIds, chord);
		if (updatedIds !== this.mychordsIds) this.saveMychordsIds(updatedIds);
	},

	addMychordsId(id) {
		const parsedId = parseChordId(id);
		if (!parsedId) {
			console.error('Unable to add an invalid chord ID to My chords:', id);
			return;
		}
		this.addMychordsChord({
			root: chordRootNames[parsedId.rootPitchClass],
			type: parsedId.type
		});
	},

	removeMychordsChord(id) {
		if (!this.canChangeMychords()) return;
		const updatedIds = removeChordFromMychords(this.mychordsIds, id);
		if (updatedIds.length !== this.mychordsIds.length) this.saveMychordsIds(updatedIds);
	},

	reorderMychordsChord(draggedId, targetId, afterTarget) {
		if (!this.canChangeMychords()) return;
		const updatedIds = moveChordInMychords(this.mychordsIds, draggedId, targetId, afterTarget);
		if (updatedIds !== this.mychordsIds) this.saveMychordsIds(updatedIds);
	},

	...chordDragMethods,

	get activeChordDragPreview() {
		return this.touchChordDrag?.active ? this.touchChordDrag : this.pointerChordDrag?.active ? this.pointerChordDrag : null;
	},

	get explorerDropAction() {
		return this.mychordsIds.includes(this.draggedChord?.id) ? 'remove' : 'add';
	},

	dropChordOnMychords(targetId) {
		if (!this.draggedChord || this.toolbar !== 'mychords') return;

		// Load before deciding whether the chord is new.
		if (!this.canChangeMychords()) {
			this.dragTarget = null;
			return;
		}

		if (this.draggedChord.source === 'mychords') {
			this.reorderMychordsChord(this.draggedChord.id, targetId);
		} else {
			const isNewChord = !this.mychordsIds.includes(this.draggedChord.id);
			this.addMychordsId(this.draggedChord.id);
			if (isNewChord && this.draggedChord.id !== targetId) {
				this.reorderMychordsChord(this.draggedChord.id, targetId, false);
			}
		}
		this.dragTarget = null;
	},

	get tuning() {
		return tuningNotes(tunings[this.selectedTuning]);
	},

	get selectedFretCount() {
		return this.selectedFrets.filter(fret => fret !== null).length;
	},

	get selectedFretPitchClasses() {
		return [...new Set(this.selectedFrets.flatMap((fret, stringIndex) =>
			fret === null
				? []
				: [(this.noteIndex(this.tuning[stringIndex]) + fret) % 12]
		))];
	},

	get selectedScalePitchClasses() {
		return [...new Set(this.selectedScaleFrets.flatMap((frets, stringIndex) =>
			frets.map(fret => (this.noteIndex(this.tuning[stringIndex]) + fret) % 12)
		))];
	},

	get finderScales() {
		return findMatchingScales(this.selectedScalePitchClasses);
	},

	get activeFinderScale() {
		if (!this.selectedFinderScale) return null;
		const { key, scale } = this.selectedFinderScale;
		const notes = this.scales[scale][key];
		const selected = this.selectedScalePitchClasses;
		const pitches = notes.map(note => this.noteIndex(note));
		return selected.length >= 3 && selected.every(pitch => pitches.includes(pitch))
			? { key, scale, notes }
			: null;
	},

	get findingScales() {
		return this.toolbar === 'chordfinder' && this.selectedFinder === 'Scales';
	},

	get showChordCategories() {
		return this.toolbar !== 'home' && this.toolbar !== 'mychords' && !this.findingScales;
	},

	get displayedChords() {
		if (this.toolbar === 'mychords') return this.mychordsChords;
		if (this.toolbar === 'chordfinder') {
			if (this.findingScales) return [];
			return filterChordsByCategory(this.finderChords, this.selectedCategory);
		}

		const comparing = this.comparingScales;
		// Read all list inputs even on cache hits so Alpine tracks their changes.
		const key = JSON.stringify([
			this.selectedCategory, this.selectedTuning, this.settings.scale, this.scaleKey,
			comparing, comparing ? this.comparison.scale : null, comparing ? this.comparisonKey : null
		]);
		if (key !== chordListKey) {
			chordList = comparing ? mergeScaleChords(
				this.chordsForScale(this.scaleNotes, this.settings.scale),
				this.chordsForScale(this.comparisonNotes, this.comparison.scale)
			) : this.primaryChords;
			chordListKey = key;
		}
		return chordList;
	},

	get mychordsChords() {
		return this.mychordsIds.flatMap(id => {
			const parsedId = parseChordId(id);
			if (!parsedId) return [];

			const root = chordRootNames[parsedId.rootPitchClass];
			const chordType = chordTypesByExtension.get(parsedId.type);
			if (!chordType) return [];

			const name = root + chordType.extension;
			const shapes = this.getChordShapes(root, chordType);
			const shapeIndex = this.getChordShapeIndex(name);
			return [{
				name,
				root,
				type: chordType.extension,
				intervals: chordType.intervals,
				shape: shapes[shapeIndex] ?? shapes[0] ?? null,
				mychordsId: id
			}];
		});
	},

	get hasSelectedChordInCurrentMode() {
		if (this.comparingScales) {
			return this.comparisonSelectedChord !== null &&
				this.displayedChords.some(chord => chord.name === this.comparisonSelectedChord);
		}
		// A selection hidden by the category tab is kept, but has no effect until it is shown again.
		return this.selectedChord !== null &&
			(this.selectedChordMode === 'chordfinder') === (this.toolbar === 'chordfinder') &&
			this.displayedChords.some(chord => chord.name === this.selectedChord);
	},

	get activeSelectedChord() {
		return this.comparingScales ? this.comparisonSelectedChord : this.selectedChord;
	},

	get availableScales() {
		return Object.keys(this.scales);
	},

	get availableKeys() {
		return keysStartingFromA(this.scales[this.settings.scale]);
	},

	get comparisonKeys() {
		return keysStartingFromA(this.scales[this.comparison.scale]);
	},

	get chordCategories() {
		return [...Object.keys(this.chordTypes), 'All'];
	},

	get selectedChordIndex() {
		return this.hasSelectedChordInCurrentMode
			? this.displayedChords.findIndex(chord => chord.name === this.activeSelectedChord)
			: -1;
	},

	get selectedChordShape() {
		return this.displayedChords.find(chord => chord.name === this.activeSelectedChord)?.shape ?? null;
	},

	get selectedChordPitchClasses() {
		const chord = this.displayedChords.find(chord => chord.name === this.activeSelectedChord);
		if (!chord) return [];

		const rootIndex = this.noteIndex(chord.root);
		return chord.intervals.map(interval => (rootIndex + interval) % 12);
	},

	get selectedChordTonePitchClasses() {
		return [...new Set(this.selectedChordPitchClasses)];
	},

	get scaleKey() {
		return this.keyForScale(this.settings);
	},

	get comparisonKey() {
		return this.keyForScale(this.comparison);
	},

	get comparingScales() {
		return this.toolbar === 'comparison-keys' || this.toolbar === 'comparison-scales';
	},

	get scaleNotes() {
		return this.scales[this.settings.scale][this.scaleKey];
	},

	get referenceNotes() {
		return this.toolbar === 'chordfinder' && this.finderCMajor
			? this.scales.Major.C
			: this.scaleNotes;
	},

	get scaleIndices() {
		return this.scaleNotes.map(note => this.noteIndex(note));
	},

	get comparisonNotes() {
		return this.scales[this.comparison.scale][this.comparisonKey];
	},

	get comparisonIndices() {
		return this.comparisonNotes.map(note => this.noteIndex(note));
	},

	noteIndex(note) {
		return noteIndices[note];
	},

	keyForScale(selection) {
		const scale = this.scales[selection.scale];
		if (selection.key in scale) return selection.key;

		const index = this.noteIndex(selection.key);
		return Object.keys(scale).find(key => this.noteIndex(key) === index);
	},

	openComparison(toolbar) {
		if (!this.comparisonInitialized) {
			this.comparison = { key: this.settings.key, scale: this.settings.scale };
			this.comparisonInitialized = true;
		}
		this.comparisonReturnToolbar = this.toolbar;
		this.toolbar = toolbar;
	},

	swapScales() {
		const original = { key: this.settings.key, scale: this.settings.scale };
		this.settings.key = this.comparison.key;
		this.settings.scale = this.comparison.scale;
		this.comparison = original;
		this.comparisonSelectedChord = null;
		this.clearSelectedChordIfUnavailable();
	},

	toggleSound() {
		this.soundMuted = !this.soundMuted;
		if (this.soundMuted) {
			previewRequest++;
			stopAudio();
		}
	},

	preview(pitches, play) {
		if (this.soundMuted) return;
		const request = ++previewRequest;
		stopAudio();
		if (!pitches) return;
		unlockAudio()
			.then(() => {
				if (request === previewRequest) return play(pitches);
			})
			.catch(error => console.error('Unable to play notes:', error));
	},

	prepareAudio() {
		if (this.soundMuted) return;
		unlockAudio().catch(error => console.error('Unable to start audio:', error));
	},

	selectKey(key) {
		const changed = key !== this.scaleKey;
		if (changed) this.comparisonSelectedChord = null;
		this.settings.key = key;
		if (changed) this.clearSelectedChordIfUnavailable();
		this.previewScale();
	},

	selectScale(scale) {
		const changed = scale !== this.settings.scale;
		if (changed) this.comparisonSelectedChord = null;
		this.settings.scale = scale;
		if (changed) this.clearSelectedChordIfUnavailable();
		this.previewScale();
	},

	clearSelectedChordIfUnavailable() {
		if (this.selectedChord !== null &&
			!this.chordsForScale(this.scaleNotes, this.settings.scale, 'All')
				.some(chord => chord.name === this.selectedChord)) {
			this.selectedChord = null;
			this.selectedChordMode = null;
			this.chordSelectionLevel = 0;
		}
	},

	selectComparisonKey(key) {
		if (key !== this.comparisonKey) this.comparisonSelectedChord = null;
		this.comparison.key = key;
		this.previewComparison();
	},

	selectComparisonScale(scale) {
		if (scale !== this.comparison.scale) this.comparisonSelectedChord = null;
		this.comparison.scale = scale;
		this.previewComparison();
	},

	selectTuning(tuning) {
		if (tuning === this.selectedTuning) return;

		previewRequest++;
		stopAudio();
		const previousNotes = this.tuning;
		this.selectedTuning = tuning;
		if (previousNotes.some((note, index) => note !== this.tuning[index])) {
			this.selectedChord = null;
			this.selectedChordMode = null;
			this.comparisonSelectedChord = null;
			this.chordSelectionLevel = 0;
			this.selectedFrets = Array(this.tuning.length).fill(null);
			this.selectedScaleFrets = Array.from({ length: this.tuning.length }, () => []);
			this.selectedFinderScale = null;
			this.finderChords = [];
		}
		this.previewTuning();
	},

	previewTuning() {
		this.preview(tunings[this.selectedTuning], playScale);
	},

	previewScale() {
		this.preview(scalePitches(this.scaleNotes), playScale);
	},

	previewComparison() {
		this.preview(scalePitches(this.comparisonNotes), playScale);
	},

	previewChord(chord) {
		this.preview(chord.shape ? chordPitches(chord.shape, tunings[this.selectedTuning]) : null,
			pitches => playChord(pitches, this.settings.stringVariation));
	},

	get notesPerString() {
		const notes = this.findingScales && this.activeFinderScale
			? this.activeFinderScale.notes
			: this.referenceNotes;
		const indices = notes.map(note => this.noteIndex(note));
		const comparisonShape = this.comparingScales && this.hasSelectedChordInCurrentMode
			? this.selectedChordShape
			: null;
		return this.tuning.map((openNote, stringIndex) => {
			const first = this.noteIndex(openNote);
			return Array.from({ length: 13 }, (_, fret) => {
				const index = (first + fret) % 12;
				const scaleIndex = indices.indexOf(index);
				if (scaleIndex === -1 && comparisonShape?.[stringIndex] === fret) {
					return this.comparisonNotes.find(note => this.noteIndex(note) === index) ?? chordRootNames[index];
				}
				return scaleIndex === -1 ? '' : notes[scaleIndex];
			});
		}).reverse();
	},

	isInScale(stringIndex, fret) {
		const openIndex = this.noteIndex(this.tuning[stringIndex]);
		const index = (openIndex + fret) % 12;
		return this.referenceNotes.some(note => this.noteIndex(note) === index);
	},

	isInSelectedChord(stringIndex, fret) {
		if (!this.hasSelectedChordInCurrentMode) return false;

		if (this.comparingScales || this.chordSelectionLevel === 1) {
			return this.selectedChordShape?.[stringIndex] === fret;
		}

		if (this.chordSelectionLevel !== 2) return false;

		const openIndex = this.noteIndex(this.tuning[stringIndex]);
		return this.selectedChordPitchClasses.includes((openIndex + fret) % 12);
	},

	chordToneClass(pitchClasses, pitchClass) {
		const toneIndex = pitchClasses.indexOf(pitchClass);
		return toneIndex >= 0 && toneIndex < 4 ? `note${toneIndex}` : '';
	},

	selectedChordToneClass(stringIndex, fret) {
		if (!this.isInSelectedChord(stringIndex, fret)) return '';

		const openIndex = this.noteIndex(this.tuning[stringIndex]);
		return this.chordToneClass(
			this.selectedChordTonePitchClasses,
			(openIndex + fret) % 12
		);
	},

	getFretNoteClasses(stringIndex, fret) {
		if (this.findingScales) {
			const inScale = this.isInScale(stringIndex, fret);
			const pitchClass = (this.noteIndex(this.tuning[stringIndex]) + fret) % 12;
			const foundScale = this.activeFinderScale;
			const inFoundScale = foundScale?.notes.some(note => this.noteIndex(note) === pitchClass);
			return {
				'in-scale': !foundScale && inScale,
				'scale-reference': !foundScale && inScale,
				'found-scale': inFoundScale,
				selected: this.selectedScaleFrets[stringIndex].includes(fret)
			};
		}

		if (this.comparingScales) {
			const pitchClass = (this.noteIndex(this.tuning[stringIndex]) + fret) % 12;
			const inPrimary = this.scaleIndices.includes(pitchClass);
			const inComparison = this.comparisonIndices.includes(pitchClass);
			const hasSelectedChord = this.hasSelectedChordInCurrentMode;
			const inChord = hasSelectedChord && this.selectedChordShape?.[stringIndex] === fret;

			return {
				'comparison-primary': inPrimary && !inComparison,
				'comparison-secondary': inComparison && !inPrimary,
				'comparison-overlap': inPrimary && inComparison,
				'comparison-chord': inChord,
				'scale-reference': hasSelectedChord && !inChord && (inPrimary || inComparison)
			};
		}

		const inScale = this.isInScale(stringIndex, fret);
		const toneClass = this.selectedChordToneClass(stringIndex, fret);

		return {
			'in-scale': inScale,
			'scale-reference': inScale && (this.toolbar === 'chordfinder' || this.hasSelectedChordInCurrentMode),
			'in-chord': this.isInSelectedChord(stringIndex, fret),
			selected: this.toolbar === 'chordfinder' &&
				!this.hasSelectedChordInCurrentMode &&
				this.selectedFrets[stringIndex] === fret,
			...(toneClass ? { [toneClass]: true } : {})
		};
	},

	chordDiagramSvg(chord) {
		if (!chord.shape) return '';

		const rootIndex = this.noteIndex(chord.root);
		const chordPitchClasses = [...new Set(
			chord.intervals.map(interval => (rootIndex + interval) % 12)
		)];
		const tones = chord.shape.map((fret, stringIndex) => {
			if (fret < 0) return undefined;

			const pitchClass = (this.noteIndex(this.tuning[stringIndex]) + fret) % 12;
			return chordPitchClasses.indexOf(pitchClass);
		});

		return renderSvg(chord.shape, tones);
	},

	selectChord(chord) {
		const isNewSelection = this.selectedChord !== chord.name || !this.hasSelectedChordInCurrentMode;
		this.selectedChord = chord.name;
		this.selectedChordMode = this.toolbar === 'chordfinder' ? 'chordfinder' : 'normal';
		this.chordSelectionLevel = 1;
		if (isNewSelection) this.previewChord(chord);
	},

	toggleFinderScale(scale) {
		this.selectedFinderScale = this.activeFinderScale?.key === scale.key &&
			this.activeFinderScale?.scale === scale.scale
			? null
			: { key: scale.key, scale: scale.scale };
	},

	isEquivalentFinderScale(scale) {
		const selected = this.activeFinderScale;
		return selected !== null &&
			(selected.key !== scale.key || selected.scale !== scale.scale) &&
			scalesShareNotes(selected.notes, scale.notes);
	},

	applyFinderScale() {
		const scale = this.activeFinderScale;
		if (!scale) return;
		if (scale.key !== this.scaleKey || scale.scale !== this.settings.scale) this.comparisonSelectedChord = null;
		this.settings.key = scale.key;
		this.settings.scale = scale.scale;
		this.selectedChord = null;
		this.selectedChordMode = null;
		this.chordSelectionLevel = 0;
		this.toolbar = 'explore';
		this.previewScale();
	},

	handleFretClick(stringIndex, fret) {
		if (this.toolbar === 'explore') {
			this.selectedFrets = Array(this.tuning.length).fill(null);
			this.selectedScaleFrets = Array.from({ length: this.tuning.length }, () => []);
			this.selectedFinderScale = null;
			this.finderChords = [];
			if (this.selectedChordMode === 'chordfinder') {
				this.selectedChord = null;
				this.selectedChordMode = null;
				this.chordSelectionLevel = 0;
			}
			this.openFinder();
		}

		if (this.findingScales) {
			const selected = this.selectedScaleFrets[stringIndex];
			this.selectedScaleFrets[stringIndex] = selected.includes(fret)
				? selected.filter(selectedFret => selectedFret !== fret)
				: [...selected, fret];
			if (!this.activeFinderScale) this.selectedFinderScale = null;
		} else if (this.toolbar === 'chordfinder') {
			this.selectedFrets[stringIndex] = this.selectedFrets[stringIndex] === fret ? null : fret;
			this.finderChords = this.findChordsForSelectedNotes();
			if (this.selectedChordMode === 'chordfinder' &&
				!this.finderChords.some(chord => chord.name === this.selectedChord)) {
				this.selectedChord = null;
				this.selectedChordMode = null;
				this.chordSelectionLevel = 0;
			}
		}
	},

	toggleChord(chord) {
		if (this.comparingScales) {
			if (this.comparisonSelectedChord === chord.name) {
				this.comparisonSelectedChord = null;
			} else {
				this.comparisonSelectedChord = chord.name;
				this.previewChord(chord);
			}
			return;
		}

		if (this.selectedChord !== chord.name || !this.hasSelectedChordInCurrentMode) {
			this.selectChord(chord);
		} else if (this.chordSelectionLevel === 1) {
			this.chordSelectionLevel = 2;
		} else {
			this.selectedChord = null;
			this.selectedChordMode = null;
			this.chordSelectionLevel = 0;
		}
	},

	handleChordKeydown(event, chordName) {
		if (event.key.toLowerCase() === 'f' && this.toolbar !== 'mychords' && !this.comparingScales) {
			const chord = this.displayedChords.find(item => item.name === chordName);
			if (chord) this.addMychordsChord(chord);
			event.preventDefault();
			return;
		}

		if (this.toolbar === 'mychords') {
			const chord = this.displayedChords.find(item => item.name === chordName);
			const id = chord ? chordId(chord) : null;
			if (id && (event.key === 'Delete' || event.key === 'Backspace')) {
				this.removeMychordsChord(id);
				event.preventDefault();
				return;
			}
			if (id && event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
				// Also at the ends, where the browser would otherwise navigate back or forward.
				event.preventDefault();
				const index = this.mychordsIds.indexOf(id);
				const targetIndex = index + (event.key === 'ArrowRight' ? 1 : -1);
				const targetId = this.mychordsIds[targetIndex];
				if (targetId) {
					this.reorderMychordsChord(id, targetId, event.key === 'ArrowRight');
				}
				return;
			}
		}

		const chords = this.displayedChords;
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
		if (this.comparingScales) {
			this.previewChord(chords[nextIndex]);
		} else {
			this.selectChord(chords[nextIndex]);
		}
		event.currentTarget.parentElement
			.querySelectorAll('.chord')[nextIndex]
			?.focus();
	},

	getChordShapes(root, chordType) {
		const cacheKey = JSON.stringify([
			this.tuning,
			root,
			chordType.intervals
		]);

		if (!generatedShapes.has(cacheKey)) {
			generatedShapes.set(cacheKey, generateChordShapes({
				tuning: this.tuning,
				root,
				intervals: chordType.intervals
			}));
		}

		return generatedShapes.get(cacheKey);
	},

	getChordShapeIndex(name) {
		return ['gCEA', 'GCEA'].includes(this.selectedTuning) ? this.chordIndices[name] ?? 0 : 0;
	},

	findChordsForSelectedNotes() {
		if (this.selectedFretCount < 2) return [];

		const selectedPitchClasses = new Set(this.selectedFretPitchClasses);
		const scalePitchClasses = new Set(this.scaleIndices);
		const scaleSuggestions = this.scaleChordSuggestions[this.settings.scale];
		const scaleChordKeys = new Set(this.scaleNotes.flatMap((root, degreeIndex) => {
			const rootIndex = this.noteIndex(root);
			const suggestedExtensions = scaleSuggestions?.[degreeIndex];

			return allChordTypes.flatMap(chordType => {
				const isSuggested = suggestedExtensions
					? suggestedExtensions.includes(chordType.extension)
					: chordType.intervals.every(interval =>
						scalePitchClasses.has((rootIndex + interval) % 12)
					);

				return isSuggested ? [`${rootIndex}:${chordType.extension}`] : [];
			});
		}));

		const rankedChords = chordRootNames.flatMap(root => {
			const rootIndex = this.noteIndex(root);

			return allChordTypes.flatMap(chordType => {
				const chordPitchClasses = [...new Set(chordType.intervals.map(interval =>
					(rootIndex + interval) % 12
				))];

				if (!matchesSelectedPitchClasses(chordPitchClasses, selectedPitchClasses)) {
					return [];
				}

				const name = root + chordType.extension;
				const shapes = this.getChordShapes(root, chordType);
				const shapeIndex = this.getChordShapeIndex(name);
				const shape = shapes[shapeIndex] ?? shapes[0] ?? null;

				return [{
					chord: {
						name,
						root,
						type: chordType.extension,
						intervals: chordType.intervals,
						shape
					},
					matchRank: finderChordMatchRank(shape, this.selectedFrets, chordPitchClasses, selectedPitchClasses),
					inScale: scaleChordKeys.has(`${rootIndex}:${chordType.extension}`)
				}];
			});
		});

		return rankedChords
			.sort((a, b) =>
				b.matchRank - a.matchRank || Number(b.inScale) - Number(a.inScale)
			)
			.map(({ chord }) => chord);
	},

	get primaryChords() {
		return this.chordsForScale(this.scaleNotes, this.settings.scale);
	},

	chordsForScale(notes, scale, category = this.selectedCategory) {
		const categories = category === 'All'
			? Object.values(this.chordTypes)
			: [this.chordTypes[category]];
		const scalePitchClasses = new Set(notes.map(note => this.noteIndex(note)));
		const scaleSuggestions = this.scaleChordSuggestions[scale];

		return notes.flatMap((root, degreeIndex) => {
			const rootIndex = this.noteIndex(root);
			const suggestedExtensions = scaleSuggestions?.[degreeIndex];

			return categories.flatMap(chordTypes =>
				chordTypes.flatMap(chordType => {
					const isSuggested = suggestedExtensions
						? suggestedExtensions.includes(chordType.extension)
						: chordType.intervals.every(interval =>
							scalePitchClasses.has((rootIndex + interval) % 12)
						);

					if (!isSuggested) {
						return [];
					}

					const name = root + chordType.extension;
					const shapes = this.getChordShapes(root, chordType);
					if (!shapes.length) return [];

					const shapeIndex = this.getChordShapeIndex(name);

					return [{
						name,
						root,
						type: chordType.extension,
						intervals: chordType.intervals,
						shape: shapes[shapeIndex] ?? shapes[0] ?? null
					}];
				})
			);
		});
	}
	};
});

Alpine.start();
