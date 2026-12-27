import { pitchClass } from './chords.js';

export function scalePitches(notes) {
	let previous = 59;
	const pitches = notes.map(note => {
		let pitch = 60 + pitchClass(note);
		while (pitch <= previous) pitch += 12;
		previous = pitch;
		return pitch;
	});
	if (pitches.length) pitches.push(pitches[0] + 12);
	return pitches;
}

export function chordPitches(shape, openPitches) {
	return shape.map((fret, index) =>
		fret < 0 ? null : openPitches[index] + fret
	);
}
