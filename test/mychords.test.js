import { deepStrictEqual, equal, notStrictEqual, strictEqual, throws } from 'node:assert/strict';
import { test } from 'node:test';
import {
	addChordToMychords,
	chordId,
	loadMychords,
	moveChordInMychords,
	normalizeMychordsIds,
	parseChordId,
	removeChordFromMychords
} from '../mychords.js';

test('a failed or damaged storage read is not reported as an empty list', () => {
	const storageWith = getItem => ({ getItem });
	const failure = new Error('blocked');

	deepStrictEqual(loadMychords(storageWith(() => null)), []);
	throws(() => loadMychords(storageWith(() => { throw failure; })), failure);
	throws(() => loadMychords(storageWith(() => '{')), SyntaxError);
	throws(() => loadMychords(storageWith(() => '{}')), SyntaxError);
});

test('My chords IDs are enharmonic and encode chord quality', () => {
	equal(chordId({ root: 'C#', type: 'm' }), chordId({ root: 'Db', type: 'm' }));
	notStrictEqual(chordId({ root: 'C#', type: 'm' }), chordId({ root: 'Db', type: '' }));
	deepStrictEqual(parseChordId(chordId({ root: 'C#', type: 'm' })), {
		rootPitchClass: 1,
		type: 'm'
	});
});

test('normalizing My chords IDs drops invalid entries and duplicates while preserving order', () => {
	deepStrictEqual(normalizeMychordsIds(['7:m', '0:', '7:m', '01:', '1:', '12:', 'bad', null]), ['7:m', '0:', '1:']);
	deepStrictEqual(normalizeMychordsIds({}), []);
});

test('adding a chord to My chords preserves order and avoids enharmonic duplicates', () => {
	const ids = ['0:'];
	const added = addChordToMychords(ids, { root: 'Db', type: 'm' });

	deepStrictEqual(added, ['0:', '1:m']);
	strictEqual(addChordToMychords(added, { root: 'C#', type: 'm' }), added);
});

test('chords can be removed and reordered before or after a target', () => {
	const ids = ['0:', '2:m', '4:'];

	deepStrictEqual(removeChordFromMychords(ids, '2:m'), ['0:', '4:']);
	deepStrictEqual(moveChordInMychords(ids, '0:', '4:', true), ['2:m', '4:', '0:']);
	deepStrictEqual(moveChordInMychords(ids, '4:', '0:', false), ['4:', '0:', '2:m']);
	strictEqual(moveChordInMychords(ids, '0:', '0:', false), ids);
});

test('moving a chord to a target position works in either direction', () => {
	const ids = ['0:', '2:m', '4:', '5:'];

	deepStrictEqual(moveChordInMychords(ids, '0:', '2:m'), ['2:m', '0:', '4:', '5:']);
	deepStrictEqual(moveChordInMychords(ids, '2:m', '0:'), ['2:m', '0:', '4:', '5:']);
	deepStrictEqual(moveChordInMychords(ids, '0:', '4:'), ['2:m', '4:', '0:', '5:']);
	deepStrictEqual(moveChordInMychords(ids, '5:', '2:m'), ['0:', '5:', '2:m', '4:']);
	strictEqual(moveChordInMychords(ids, '0:', '0:'), ids);
	strictEqual(moveChordInMychords(ids, '0:', 'missing'), ids);
});
