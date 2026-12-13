// Open-string MIDI pitches, ordered from fourth string to first.
export const tunings = {
	gCEA: [67, 60, 64, 69],
	GCEA: [55, 60, 64, 69],
	'aDF#B': [69, 62, 66, 71],
	DGBE: [50, 55, 59, 64]
};

const pitchNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function tuningNotes(pitches) {
	return pitches.map(pitch => pitchNames[pitch % 12]);
}
