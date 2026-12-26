import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import scales, { findMatchingScales, scalesShareNotes } from '../scales.js';
import { pitchClass } from '../chords.js';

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
