import * as Tone from 'tone';

const config = {
	attackNoise: 0.8,
	baseDampening: 3500,
	resonance: 0.985,
	release: 0.5,
	bodyFreq: 550,
	bodyGain: 6,
	reverbDecay: 1.4,
	reverbWet: 0.18,
	strumSpeed: 0.035,
	scaleSpeed: 300
};

let strings;
let timers = [];
let sounding = new Set();

export function unlockAudio() {
	return Tone.start();
}

function createStrings() {
	const bodyFilter = new Tone.Filter({
		type: 'peaking', frequency: config.bodyFreq, Q: 2.5, gain: config.bodyGain
	});
	const bodyEQ = new Tone.EQ3({
		low: -5, mid: 2, high: -2, lowFrequency: 250, highFrequency: 3500
	});
	const reverb = new Tone.Reverb({
		decay: config.reverbDecay, wet: config.reverbWet
	}).toDestination();
	bodyFilter.chain(bodyEQ, reverb);

	return [
		{ dampOffset: 100, pan: -0.15 },
		{ dampOffset: -400, pan: -0.05 },
		{ dampOffset: 0, pan: 0.05 },
		{ dampOffset: 400, pan: 0.15 }
	].map(({ dampOffset, pan }) => {
		const panner = new Tone.Panner(pan).connect(bodyFilter);
		const synth = new Tone.PluckSynth({
			attackNoise: config.attackNoise,
			dampening: config.baseDampening + dampOffset,
			resonance: config.resonance,
			release: config.release
		}).connect(panner);
		synth.volume.value = -6;
		return synth;
	});
}

export function stopAudio() {
	timers.forEach(clearTimeout);
	timers = [];
	for (const synth of sounding) synth.triggerRelease();
	sounding = new Set();
}

function playPitches(pitches, interval) {
	stopAudio();
	strings ??= createStrings();
	pitches.forEach((pitch, index) => {
		if (pitch === null) return;
		timers.push(setTimeout(() => {
			const synth = strings[index % strings.length];
			synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12));
			sounding.add(synth);
		}, index * interval));
	});
}

export function playScale(pitches) {
	playPitches(pitches, config.scaleSpeed);
}

export function playChord(pitches) {
	stopAudio();
	strings ??= createStrings();
	// Tone.now() includes lookahead so the whole strum can be scheduled in sync.
	const start = Tone.now();
	pitches.forEach((pitch, index) => {
		if (pitch === null) return;
		const synth = strings[index];
		synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12), start + index * config.strumSpeed);
		sounding.add(synth);
	});
}
