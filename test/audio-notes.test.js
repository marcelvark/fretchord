import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { chordPitches, playbackPlan, resonantPair, scalePitches } from '../audio-notes.js';
import scales from '../scales.js';
import { tunings } from '../tunings.js';

test('scale pitches ascend across octave boundaries and enharmonic spellings', () => {
	deepStrictEqual(scalePitches(['Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F']), [66, 68, 70, 71, 73, 75, 77, 78]);
	deepStrictEqual(scalePitches(['B', 'C#', 'D#', 'E#']), [71, 73, 75, 77, 83]);
	deepStrictEqual(scalePitches(scales['Harm. Min.'].A), [69, 71, 72, 74, 76, 77, 80, 81]);
	deepStrictEqual(scalePitches(scales['Mel. Min.'].A), [69, 71, 72, 74, 76, 78, 80, 81]);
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

test('resonator selects a shared harmonic of two sounding strings', () => {
	const pair = resonantPair([67, 60, 64, 72]);
	equal(pair.sourceIndex, 1);
	equal(pair.targetIndex, 3);
	ok(Math.abs(pair.frequency - 523.251) < 0.01);

	const fifth = resonantPair([60, 67]);
	equal(fifth.sourceIndex, 0);
	equal(fifth.targetIndex, 1);
	ok(Math.abs(fifth.frequency - 783.991) < 0.01);
});

test('resonator ignores muted strings and pitches without close harmonics', () => {
	const pair = resonantPair([null, 60, null, 72]);
	equal(pair.sourceIndex, 1);
	equal(pair.targetIndex, 3);
	equal(resonantPair([60, null, null, null]), null);
	equal(resonantPair([60, 61]), null);
	equal(resonantPair([null, null, null, null]), null);
});

test('resonator follows the selected tuning and respects its frequency range', () => {
	const standard = resonantPair([60, 67]);
	const dTuning = resonantPair([62, 69]);
	ok(Math.abs(dTuning.frequency / standard.frequency - 2 ** (2 / 12)) < 1e-10);
	equal(resonantPair([120, 120]), null);
});

test('string variation preserves pitches, muted strings and strum order', () => {
	const pitches = [67, null, 64, 72];
	const plain = playbackPlan(pitches, 0.035);
	const varied = playbackPlan(pitches, 0.035, true);
	deepStrictEqual(varied.map(({ pitch, stringIndex }) => [pitch, stringIndex]),
		[[67, 0], [64, 2], [72, 3]]);
	for (const property of ['time', 'attack', 'brightness', 'resonance']) {
		ok(varied.some((note, index) => note[property] !== plain[index][property]), property);
	}
	ok(varied.some((note, index) => Math.abs(note.time - plain[index].time) > 0.003));
	ok(varied.some(note => Math.abs(note.attack - 1) > 0.05));
	ok(varied.some(note => Math.abs(note.brightness - 1) > 0.05));
	ok(varied.some(note => Math.abs(note.resonance) > 0.0003));
	for (let index = 0; index < varied.length; index++) {
		const note = varied[index];
		const original = plain[index];
		ok(Math.abs(note.time - original.time) <= 0.005);
		ok(note.attack >= 0.93 && note.attack <= 1.07);
		ok(note.brightness >= 0.93 && note.brightness <= 1.07);
		ok(Math.abs(note.resonance) <= 0.0005);
		if (index) ok(note.time > varied[index - 1].time);
	}
});

test('unvaried playback retains string timing and resets adjustments', () => {
	const plan = playbackPlan([60, 62, 64, 65, 67], 0.3);
	deepStrictEqual(plan.map(({ pitch, stringIndex }) => [pitch, stringIndex]),
		[[60, 0], [62, 1], [64, 2], [65, 3], [67, 0]]);
	for (const [index, note] of plan.entries()) {
		deepStrictEqual([note.time, note.attack, note.brightness, note.resonance],
			[index * 0.3, 1, 1, 0]);
	}
});
