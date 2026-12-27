import { pitchClass } from './chords.js';

const stringVariations = [
	{ attack: 0.94, brightness: 1.06, resonance: -0.00045, timing: 0 },
	{ attack: 1.06, brightness: 0.94, resonance: 0.0003, timing: -0.003 },
	{ attack: 0.97, brightness: 1.045, resonance: -0.0003, timing: 0.0045 },
	{ attack: 1.03, brightness: 0.955, resonance: 0.00045, timing: -0.0015 }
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

export function playbackPlan(pitches, interval, varied = false) {
	return pitches.flatMap((pitch, index) => {
		if (pitch === null) return [];
		const stringIndex = index % stringVariations.length;
		const variation = varied ? stringVariations[stringIndex] : null;
		return [{
			pitch,
			stringIndex,
			time: index * interval + (variation?.timing ?? 0),
			attack: variation?.attack ?? 1,
			brightness: variation?.brightness ?? 1,
			resonance: variation?.resonance ?? 0
		}];
	});
}
