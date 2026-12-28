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

export function resonantPair(pitches) {
	let best = null;
	let bestScore = 0;
	for (let sourceIndex = 0; sourceIndex < pitches.length; sourceIndex++) {
		if (pitches[sourceIndex] === null) continue;
		const sourceFrequency = 440 * 2 ** ((pitches[sourceIndex] - 69) / 12);
		for (let targetIndex = sourceIndex + 1; targetIndex < pitches.length; targetIndex++) {
			if (pitches[targetIndex] === null) continue;
			const targetFrequency = 440 * 2 ** ((pitches[targetIndex] - 69) / 12);
			for (let sourceHarmonic = 1; sourceHarmonic <= 5; sourceHarmonic++) {
				for (let targetHarmonic = 1; targetHarmonic <= 5; targetHarmonic++) {
					const frequency = targetFrequency * targetHarmonic;
					if (frequency > 3000) continue;
					const cents = Math.abs(1200 * Math.log2(sourceFrequency * sourceHarmonic / frequency));
					if (cents >= 18) continue;
					const score = (1 - cents / 18) / (sourceHarmonic * targetHarmonic);
					if (score > bestScore) {
						bestScore = score;
						best = { sourceIndex, targetIndex, frequency };
					}
				}
			}
		}
	}
	return best;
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
