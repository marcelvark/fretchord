import { deepStrictEqual, equal, notStrictEqual, strictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import {
	addChordToSet,
	chordId,
	moveChordInSet,
	normalizeChordsetIds,
	parseChordId,
	removeChordFromSet
} from '../chordset.js';

test('chordset chord IDs are enharmonic and encode chord quality', () => {
	equal(chordId({ root: 'C#', type: 'm' }), chordId({ root: 'Db', type: 'm' }));
	notStrictEqual(chordId({ root: 'C#', type: 'm' }), chordId({ root: 'Db', type: '' }));
	deepStrictEqual(parseChordId(chordId({ root: 'C#', type: 'm' })), {
		rootPitchClass: 1,
		type: 'm'
	});
});

test('normalizing chordset IDs drops invalid entries and duplicates while preserving order', () => {
	deepStrictEqual(normalizeChordsetIds(['7:m', '0:', '7:m', '01:', '1:', '12:', 'bad', null]), ['7:m', '0:', '1:']);
	deepStrictEqual(normalizeChordsetIds({}), []);
});

test('adding a chord to the chordset preserves order and avoids enharmonic duplicates', () => {
	const ids = ['0:'];
	const added = addChordToSet(ids, { root: 'Db', type: 'm' });

	deepStrictEqual(added, ['0:', '1:m']);
	strictEqual(addChordToSet(added, { root: 'C#', type: 'm' }), added);
});

test('chords can be removed and reordered before or after a target', () => {
	const ids = ['0:', '2:m', '4:'];

	deepStrictEqual(removeChordFromSet(ids, '2:m'), ['0:', '4:']);
	deepStrictEqual(moveChordInSet(ids, '0:', '4:', true), ['2:m', '4:', '0:']);
	deepStrictEqual(moveChordInSet(ids, '4:', '0:', false), ['4:', '0:', '2:m']);
	strictEqual(moveChordInSet(ids, '0:', '0:', false), ids);
});

test('moving a chord to a target position works in either direction', () => {
	const ids = ['0:', '2:m', '4:', '5:'];

	deepStrictEqual(moveChordInSet(ids, '0:', '2:m'), ['2:m', '0:', '4:', '5:']);
	deepStrictEqual(moveChordInSet(ids, '2:m', '0:'), ['2:m', '0:', '4:', '5:']);
	deepStrictEqual(moveChordInSet(ids, '0:', '4:'), ['2:m', '4:', '0:', '5:']);
	deepStrictEqual(moveChordInSet(ids, '5:', '2:m'), ['0:', '5:', '2:m', '4:']);
	strictEqual(moveChordInSet(ids, '0:', '0:'), ids);
	strictEqual(moveChordInSet(ids, '0:', 'missing'), ids);
});
