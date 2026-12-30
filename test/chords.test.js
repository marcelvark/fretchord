import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { chordIntervals, filterChordsByCategory, finderChordMatchRank, generateChordShapes, matchesSelectedPitchClasses, mergeScaleChords, pitchClass } from '../chords.js';
import { tunings, tuningNotes } from '../tunings.js';

test('comparison merges enharmonic chords and distinguishes chord types', () => {
  const primary = [
    { name: 'F#', root: 'F#', type: '', shape: [1, 2, 1, 0] },
    { name: 'Cm', root: 'C', type: 'm' }
  ];
  const comparison = [
    { name: 'Gb', root: 'Gb', type: '', shape: [3, 1, 2, 1] },
    { name: 'C', root: 'C', type: '' },
    { name: 'B#', root: 'B#', type: '' }
  ];

  deepStrictEqual(mergeScaleChords(primary, comparison), [
    { ...comparison[1], comparisonClass: 'comparison-secondary' },
    { ...primary[1], comparisonClass: 'comparison-primary' },
    { ...primary[0], comparisonClass: 'comparison-overlap' }
  ]);
  equal(primary[0].comparisonClass, undefined);
});

test('comparison chords are sorted alphabetically across both scales', () => {
  const primary = [
    { name: 'F#m', root: 'F#', type: 'm' },
    { name: 'Bb', root: 'Bb', type: '' }
  ];
  const comparison = [
    { name: 'C#', root: 'C#', type: '' },
    { name: 'B', root: 'B', type: '' }
  ];

  deepStrictEqual(mergeScaleChords(primary, comparison).map(chord => chord.name), ['B', 'Bb', 'C#', 'F#m']);
});

test('one selected pitch matches chords containing it, but no selection matches nothing', () => {
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([4])), true);
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([2])), false);
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set()), false);
});

test('multiple selected pitches match chords containing every selected pitch', () => {
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([0, 4])), true);
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([0, 4, 7])), true);
  equal(matchesSelectedPitchClasses([0, 4, 7, 10], new Set([0, 4, 7])), true);
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([0, 4, 8])), false);
  equal(matchesSelectedPitchClasses([0, 4, 7], new Set([0, 4, 7, 10])), false);
});

test('finder ranks displayed fingering, exact notes, then chords with extra notes', () => {
  const selectedFrets = [0, 0, 0, null];
  const selectedPitches = new Set([0, 4, 7]);
  const chordPitches = [0, 4, 7];

  equal(finderChordMatchRank([0, 0, 0, -1], selectedFrets, chordPitches, selectedPitches), 2);
  equal(finderChordMatchRank([0, 0, 0, 3], selectedFrets, chordPitches, selectedPitches), 1);
  equal(finderChordMatchRank(null, selectedFrets, chordPitches, selectedPitches), 1);
  equal(finderChordMatchRank([0, 0, 0, 0], selectedFrets, [0, 4, 7, 9], selectedPitches), 0);
});

test('finder category filtering keeps matching chord types in their ranked order', () => {
  const chords = [
    { name: 'C7', type: '7' },
    { name: 'Cm', type: 'm' },
    { name: 'C', type: '' },
    { name: 'Cm7', type: 'm7' }
  ];

  deepStrictEqual(filterChordsByCategory(chords, 'Basic').map(chord => chord.name), ['Cm', 'C']);
  deepStrictEqual(filterChordsByCategory(chords, 'Soul').map(chord => chord.name), ['C7', 'Cm7']);
  deepStrictEqual(filterChordsByCategory(chords, 'Tense'), []);
  deepStrictEqual(filterChordsByCategory(chords, 'All'), chords);
});

test('expanded shapes include the preferred Cm9 fingering', () => {
  const shapes = generateChordShapes({ root: 'C', intervals: chordIntervals.m9 });

  deepStrictEqual(shapes[0], [7, 0, 6, 6]);
  deepStrictEqual(shapes[1], [5, 3, 6, 5]);
});

test('wide shapes are removed before the shape limit is applied', () => {
  const shapes = generateChordShapes({ root: 'C', intervals: chordIntervals.sus4 });

  equal(shapes.length, 10);
  equal(shapes.some(shape => shape.join(',') === '0,7,1,3'), false);
  deepStrictEqual(shapes[9], [0, 7, 8, 8]);
});

test('shapes spanning six frets are excluded from five-fret diagrams', () => {
  const shapes = generateChordShapes({ root: 'C', intervals: chordIntervals['5'] });

  // The checks for wide shapes would also pass if no shapes were generated.
  equal(shapes.length, 10);
  deepStrictEqual(shapes[0], [0, 0, 3, 3]);
  equal(shapes.some(shape => shape.join(',') === '0,0,8,3'), false);
  equal(shapes.every(shape => {
    const fretted = shape.filter(fret => fret > 0);
    return fretted.length === 0 || Math.max(...fretted) - Math.min(...fretted) < 5;
  }), true);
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
