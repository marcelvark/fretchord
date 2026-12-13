import { deepStrictEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { chordPitches, scalePitches } from '../audio-notes.js';

test('scale pitches ascend across octave boundaries and enharmonic spellings', () => {
	deepStrictEqual(scalePitches(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F']), [66, 68, 70, 71, 73, 75, 77]);
	deepStrictEqual(scalePitches(['B', 'C#', 'D#', 'E#']), [71, 73, 75, 77]);
});

test('chord pitches follow the displayed shape and skip muted strings', () => {
	deepStrictEqual(chordPitches([0, 0, 0, 3], ['G', 'C', 'E', 'A']), [67, 60, 64, 72]);
	deepStrictEqual(chordPitches([-1, 0, 6, 6], ['G', 'C', 'E', 'A']), [null, 60, 70, 75]);
});
