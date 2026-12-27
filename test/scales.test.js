import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import scales, { findMatchingScales, scalesShareNotes } from '../scales.js';
import { pitchClass } from '../chords.js';

test('harmonic and melodic minor have correct intervals and note spellings in every key', () => {
	for (const [name, intervals] of [
		['Harm. Min.', [0, 2, 3, 5, 7, 8, 11]],
		['Mel. Min.', [0, 2, 3, 5, 7, 9, 11]]
	]) {
		const keys = Object.entries(scales[name]);
		equal(keys.length, 12);
		equal(new Set(keys.map(([key]) => pitchClass(key))).size, 12);
		for (const [key, notes] of keys) {
			equal(notes[0], key);
			deepStrictEqual(notes.map(note => (pitchClass(note) - pitchClass(key) + 12) % 12), intervals, `${key} ${name}`);
			equal(new Set(notes.map(note => note[0])).size, 7, `${key} ${name}`);
		}
	}
	deepStrictEqual(scales['Harm. Min.'].A, ['A', 'B', 'C', 'D', 'E', 'F', 'G#']);
	deepStrictEqual(scales['Mel. Min.'].A, ['A', 'B', 'C', 'D', 'E', 'F#', 'G#']);
});

test('scale finder distinguishes the new minor scales', () => {
	for (const name of ['Harm. Min.', 'Mel. Min.']) {
		const notes = scales[name].A;
		const matches = findMatchingScales(notes.map(pitchClass));
		ok(matches.some(match => match.key === 'A' && match.scale === name));
		ok(!matches.some(match => match.key === 'A' && match.scale === 'Minor'));
	}
});

test('scale finder requires three distinct pitches', () => {
	deepStrictEqual(findMatchingScales([]), []);
	deepStrictEqual(findMatchingScales([0, 4, 0, 4]), []);
	ok(findMatchingScales([0, 4, 7]).length > 0);
});

test('scale finder matches all pitches and preserves distinct scale names and spellings', () => {
	const matches = findMatchingScales([0, 4, 7]);
	ok(matches.some(({ key, scale }) => key === 'C' && scale === 'Major'));
	ok(matches.some(({ key, scale }) => key === 'A' && scale === 'Minor'));
	ok(matches.every(({ notes }) => [0, 4, 7].every(note => notes.map(pitchClass).includes(note))));
	const flatMatch = findMatchingScales([1, 5, 8]).find(({ key, scale }) => key === 'Db' && scale === 'Major');
	deepStrictEqual(flatMatch.notes, scales.Major.Db);
	equal(findMatchingScales([0, 1, 2, 3, 4, 5, 6, 7]).length, 0);
});

test('equivalent scales have the same pitch classes regardless of order or spelling', () => {
	equal(scalesShareNotes(scales.Major.C, scales.Minor.A), true);
	equal(scalesShareNotes(['Gb', 'Cb', 'Db'], ['C#', 'B', 'F#', 'Gb']), true);
	equal(scalesShareNotes(scales.Major.C, scales['Major Pent.'].C), false);
	equal(scalesShareNotes(scales.Major.C, scales.Major.G), false);
});
