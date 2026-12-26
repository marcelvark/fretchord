import { pitchClass } from './chords.js';

const sympatheticRatios = [
	[5, 4],
	[4, 3],
	[3, 2],
	[2, 1],
	[5, 3],
	[3, 1],
	[4, 1],
	[5, 1]
];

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

export function sympatheticPitches(pitches) {
	const sounding = pitches
		.map((pitch, index) => ({ pitch, index }))
		.filter(note => note.pitch !== null);
	return sounding
		.filter(target => sounding.some(source => {
			if (source.index === target.index || source.pitch >= target.pitch) return false;
			const ratio = 2 ** ((target.pitch - source.pitch) / 12);
			return sympatheticRatios.some(([numerator, denominator]) =>
				Math.abs(1200 * Math.log2(ratio / (numerator / denominator))) <= 25
			);
		}))
		.map(note => note.pitch);
}
