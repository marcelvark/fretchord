import { pitchClass } from './chords.js';

export function scalePitches(notes) {
	let previous = 59;
	return notes.map(note => {
		let pitch = 60 + pitchClass(note);
		while (pitch <= previous) pitch += 12;
		previous = pitch;
		return pitch;
	});
}

export function chordPitches(shape, tuning) {
	return shape.map((fret, index) =>
		fret < 0 ? null : 60 + pitchClass(tuning[index]) + fret
	);
}
