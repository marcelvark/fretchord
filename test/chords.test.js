import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { chordIntervals, generateChordShapes } from '../chords.js';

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
