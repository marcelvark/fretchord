export const NOTE_VALUES = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11
};

export const CHORD_MAX_FRET = 12;
export const CHORD_SHAPE_LIMIT = 10;
export const CHORD_DIAGRAM_ROWS = 6;

export const chordTypes = {
  'Basic': [
      { name: 'Major', extension: '', intervals:                   [0, 4,  7    ] },
      { name: 'Minor', extension: 'm', intervals:                  [0, 3,  7    ] },
      { name: 'Power', extension: '5', intervals:                  [0, 7        ] },
  ],
  'Open': [
      { name: 'Sus2', extension: 'sus2', intervals:                [0, 2,  7    ] },
      { name: 'Sus4', extension: 'sus4', intervals:                [0, 5,  7    ] },
      { name: 'Sus2 Dominant 7', extension: '7sus2', intervals:    [0, 2,  7, 10] },
      { name: 'Sus4 Dominant 7', extension: '7sus4', intervals:    [0, 5,  7, 10] },
  ],
  'Warm': [
      { name: '6th', extension: '6', intervals:                    [0, 4,  7,  9] },
      { name: 'Minor 6th', extension: 'm6', intervals:             [0, 3,  7,  9] },
      { name: 'Add 9', extension: 'add9', intervals:               [0, 4,  7, 14] },
      { name: 'Minor Add 9', extension: 'madd9', intervals:        [0, 3,  7, 14] },
      { name: 'Major 9', extension: 'maj9', intervals:             [0, 4, 11, 14] },
      { name: 'Minor 9', extension: 'm9', intervals:               [0, 3, 10, 14] },
  ],
  'Soul': [
      { name: 'Dominant 7', extension: '7', intervals:             [0, 4,  7, 10] },
      { name: 'Minor 7', extension: 'm7', intervals:               [0, 3,  7, 10] },
      { name: 'Major 7', extension: 'maj7', intervals:             [0, 4,  7, 11] },
      { name: 'Minor Major 7', extension: 'mM7', intervals:      [0, 3,  7, 11] },
      { name: 'Half-Diminished', extension: 'm7b5', intervals:     [0, 3,  6, 10] },
      { name: 'Minor Major 7 b5', extension: 'mM7b5', intervals: [0, 3,  6, 11] },
      { name: 'Major 7 b5', extension: 'maj7b5', intervals:        [0, 4,  6, 11] },
      { name: 'Major 7 #5', extension: 'maj7#5', intervals:        [0, 4,  8, 11] },
      { name: '9', extension: '9', intervals:                      [0, 4, 10, 14] },
      { name: '11', extension: '11', intervals:                    [0, 4, 10, 17] },
      { name: '13', extension: '13', intervals:                    [0, 4, 10, 21] },
      { name: 'Minor 11', extension: 'm11', intervals:             [0, 3, 10, 17] },
      { name: 'Minor 13', extension: 'm13', intervals:             [0, 3,  9, 21] },
  ],
  'Tense': [
      { name: 'Diminished', extension: 'dim', intervals:           [0, 3,  6    ] },
      { name: 'Diminished 7', extension: 'dim7', intervals:        [0, 3,  6,  9] },
      { name: 'Augmented', extension: 'aug', intervals:            [0, 4,  8    ] },
      { name: 'Augmented 7', extension: 'aug7', intervals:         [0, 4,  8, 10] },
      { name: 'Dominant 7 b5', extension: '7b5', intervals:        [0, 4,  6, 10] },
      { name: 'Dominant 7 b9', extension: '7b9', intervals:        [0, 4,  7, 13] },
      { name: 'Dominant 7 b9 #5', extension: '7b9#5', intervals:   [0, 4,  8, 13] },
      { name: 'Dominant 7 #9', extension: '7#9', intervals:        [0, 4, 10, 15] },
  ]
};

// Flat list for easy iteration
export const chordTypesList = Object.values(chordTypes).flat();

export function filterChordsByCategory(chords, category) {
  if (category === 'All') return chords;
  const extensions = new Set(chordTypes[category].map(chord => chord.extension));
  return chords.filter(chord => extensions.has(chord.type));
}

// Backward-compatible lookup by extension
export const chordIntervals = {};
chordTypesList.forEach(chord => {
  chordIntervals[chord.extension] = chord.intervals;
});

export const chordIndices = {
  "C#": 1,
  "C#dim": 2,
  "C#m": 3,
  "Cdim": 1,
  "Cm9": 1,
  "E6": 1,
  "Edim": 1,
  "Em": 2
}
export function pitchClass(note) {
  const match = note.match(/^([A-Ga-g])([#b]*)(-?\d+)?$/);
  if (!match) {
      throw new Error(`Invalid note: ${note}`);
  }
  const [, letter, accidental] = match;
  let value = NOTE_VALUES[letter.toUpperCase()];
  for (const symbol of accidental) {
      value += symbol === "#" ? 1 : -1;
  }
  return ((value % 12) + 12) % 12;
}

export function mergeScaleChords(primary, comparison) {
  const chords = new Map();
  const keyFor = chord => `${pitchClass(chord.root)}:${chord.type}`;

  for (const chord of primary) {
    const key = keyFor(chord);
    if (!chords.has(key)) chords.set(key, { ...chord, comparisonClass: 'comparison-primary' });
  }
  for (const chord of comparison) {
    const key = keyFor(chord);
    const existing = chords.get(key);
    if (existing) {
      if (existing.comparisonClass === 'comparison-primary') existing.comparisonClass = 'comparison-overlap';
    } else {
      chords.set(key, { ...chord, comparisonClass: 'comparison-secondary' });
    }
  }
  return [...chords.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function matchesSelectedPitchClasses(chordPitchClasses, selectedPitchClasses) {
  return selectedPitchClasses.size > 0 &&
      [...selectedPitchClasses].every(pitch => chordPitchClasses.includes(pitch));
}

export function finderChordMatchRank(shape, selectedFrets, chordPitchClasses, selectedPitchClasses) {
  if (shape && shape.length === selectedFrets.length &&
      shape.every((fret, index) => fret === (selectedFrets[index] ?? -1))) return 2;
  return chordPitchClasses.length === selectedPitchClasses.size ? 1 : 0;
}

export function generateChord({
  tuning = ["G4", "C4", "E4", "A4"],
  root = "C",
  intervals = [0, 4, 7],
  maxFret = 12,
  limit = 20
}) {
  const rootValue = pitchClass(root);
  const required = new Set(
      intervals.map(i => (rootValue + i) % 12)
  );
  const choices = tuning.map(note => {
      const open = pitchClass(note);
      const frets = [];
      for (let fret = 0; fret <= maxFret; fret++) {
          if (required.has((open + fret) % 12)) {
              frets.push(fret);
          }
      }
      frets.unshift(-1);
      return frets;
  });
  const results = [];
  function search(index, frets) {
      if (index === choices.length) {
          const played = new Set(
              frets
                  .map((fret, i) =>
                      fret < 0 ? null :
                          (pitchClass(tuning[i]) + fret) % 12
                  )
                  .filter(note => note !== null)
          );
          if (![...required].every(n => played.has(n))) {
              return;
          }
          const active = frets.filter(f => f > 0);
          const highest = active.length ? Math.max(...active) : 0;
          const lowest = active.length ? Math.min(...active) : 0;
          const span = highest - lowest;
          const score =
              highest * 4 +
              span * 2 +
              frets.reduce((sum, f) => sum + Math.max(0, f), 0) +
              active.length +
              frets.filter(f => f === -1).length * 20;
          results.push({
              frets: [...frets],
              score
          });
          return;
      }
      for (const fret of choices[index]) {
          search(index + 1, [...frets, fret]);
      }
  }
  search(0, []);
  results.sort((a, b) => a.score - b.score);
  const seen = new Set();
  return results
      .filter(result => {
          const key = result.frets.join(",");
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
      })
      .slice(0, limit)
      .map(result => result.frets);
}

export function generateChordShapes({ tuning, root, intervals }) {
  return generateChord({
      tuning,
      root,
      intervals,
      maxFret: CHORD_MAX_FRET,
      limit: Infinity
  })
      .filter(shape => {
          const fretted = shape.filter(fret => fret > 0);
          return fretted.length === 0 || Math.max(...fretted) - Math.min(...fretted) < CHORD_DIAGRAM_ROWS - 1;
      })
      .slice(0, CHORD_SHAPE_LIMIT);
}
