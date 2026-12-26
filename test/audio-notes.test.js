import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { chordPitches, scalePitches, sympatheticPitches } from '../audio-notes.js';
import scales from '../scales.js';
import { tunings } from '../tunings.js';

test('scale pitches ascend across octave boundaries and enharmonic spellings', () => {
	deepStrictEqual(scalePitches(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F']), [66, 68, 70, 71, 73, 75, 77, 78]);
	deepStrictEqual(scalePitches(['B', 'C#', 'D#', 'E#']), [71, 73, 75, 77, 83]);
});

test('all scale previews end on the root one octave higher', () => {
	for (const keys of Object.values(scales)) {
		for (const notes of Object.values(keys)) {
			const pitches = scalePitches(notes);
			deepStrictEqual(pitches.length, notes.length + 1);
			deepStrictEqual(pitches.at(-1), pitches[0] + 12);
		}
	}
	deepStrictEqual(scalePitches([]), []);
});

test('chord pitches follow the displayed shape and skip muted strings', () => {
	deepStrictEqual(chordPitches([0, 0, 0, 3], tunings.gCEA), [67, 60, 64, 72]);
	deepStrictEqual(chordPitches([-1, 0, 6, 6], tunings.gCEA), [null, 60, 70, 75]);
});

test('chord playback uses the string octaves of each tuning', () => {
	const shape = [0, 0, 0, 3];
	deepStrictEqual(chordPitches(shape, tunings.GCEA), [55, 60, 64, 72]);
	deepStrictEqual(chordPitches(shape, tunings['aDF#B']), [69, 62, 66, 74]);
	deepStrictEqual(chordPitches(shape, tunings.DGBE), [50, 55, 59, 67]);
});

test('sympathetic pitches include chord tones close to harmonic ratios', () => {
	deepStrictEqual(sympatheticPitches([60, 64, 67, 72]), [64, 67, 72]);
});

test('sympathetic pitches ignore muted strings and unrelated intervals', () => {
	deepStrictEqual(sympatheticPitches([null, 60, 61, 63]), []);
});
