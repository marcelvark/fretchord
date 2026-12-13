import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { chordIntervals, generateChordShapes, pitchClass } from '../chords.js';
import { tunings, tuningNotes } from '../tunings.js';

test('expanded shapes include the preferred Cm9 fingering', () => {
  const shapes = generateChordShapes({ root: 'C', intervals: chordIntervals.m9 });

  deepStrictEqual(shapes[0], [7, 0, 6, 6]);
  deepStrictEqual(shapes[1], [5, 3, 6, 5]);
});

test('wide shapes are removed before the shape limit is applied', () => {
  const shapes = generateChordShapes({ root: 'C', intervals: chordIntervals.sus4 });

  equal(shapes.length, 10);
  equal(shapes.some(shape => shape.join(',') === '0,7,1,3'), false);
  deepStrictEqual(shapes[9], [-1, 5, 3, 3]);
});

test('shape generation respects the requested tuning', () => {
  const shapes = generateChordShapes({
    tuning: ['A', 'D', 'F#', 'B'],
    root: 'C',
    intervals: chordIntervals.m9
  });

  deepStrictEqual(shapes[0], [3, 0, 4, 4]);
});

test('preset tunings transpose chord shapes while high and low G share shapes', () => {
  const shape = [0, 0, 0, 3];
  const standardNotes = tuningNotes(tunings.gCEA);
  const standardShapes = generateChordShapes({ tuning: standardNotes, root: 'C', intervals: chordIntervals[''] });

  deepStrictEqual(tuningNotes(tunings.GCEA), standardNotes);
  deepStrictEqual(generateChordShapes({ tuning: tuningNotes(tunings.GCEA), root: 'C', intervals: chordIntervals[''] }), standardShapes);
  for (const [tuning, root] of [[tunings.gCEA, 'C'], [tunings['aDF#B'], 'D'], [tunings.DGBE, 'G']]) {
    const notes = tuningNotes(tuning);
    const played = new Set(shape.map((fret, index) => (pitchClass(notes[index]) + fret) % 12));
    deepStrictEqual([...played].sort((a, b) => a - b),
      chordIntervals[''].map(interval => (pitchClass(root) + interval) % 12).sort((a, b) => a - b));
    deepStrictEqual(generateChordShapes({ tuning: notes, root, intervals: chordIntervals[''] }), standardShapes);
  }
});
