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
	scaleSpeed: 0.3
};

let sound;
let soundReady;

export function unlockAudio() {
	return Tone.start().then(getSound);
}

function createSound() {
	const output = new Tone.Gain(1).toDestination();
	const bodyFilter = new Tone.Filter({
		type: 'peaking', frequency: config.bodyFreq, Q: 2.5, gain: config.bodyGain
	});
	const bodyEQ = new Tone.EQ3({
		low: -5, mid: 2, high: -2, lowFrequency: 250, highFrequency: 3500
	});
	const reverb = new Tone.Reverb({
		decay: config.reverbDecay, wet: config.reverbWet
	}).connect(output);
	bodyFilter.chain(bodyEQ, reverb);

	const strings = [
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

	return { output, reverb, strings };
}

function getSound() {
	if (!sound) {
		sound = createSound();
		soundReady = sound.reverb.ready;
	}
	return soundReady.then(() => sound);
}

export function stopAudio() {
	if (!sound) return;
	const now = Tone.immediate();
	sound.output.gain.cancelScheduledValues(now);
	sound.output.gain.setValueAtTime(1, now);
	sound.output.gain.linearRampToValueAtTime(0, now + 0.01);
	for (const synth of sound.strings) {
		const release = synth.release;
		synth.release = 0.01;
		synth.triggerRelease(now);
		synth.release = release;
	}
}

async function playPitches(pitches, interval) {
	const audio = await getSound();
	// Schedule the entire sequence on the audio clock, not JavaScript timers.
	const start = Tone.now();
	audio.output.gain.cancelScheduledValues(start);
	audio.output.gain.setValueAtTime(0, start);
	audio.output.gain.linearRampToValueAtTime(1, start + 0.01);
	pitches.forEach((pitch, index) => {
		if (pitch === null) return;
		const synth = audio.strings[index % audio.strings.length];
		synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12), start + 0.02 + index * interval);
	});
}

export function playScale(pitches) {
	playPitches(pitches, config.scaleSpeed);
}

export function playChord(pitches) {
	playPitches(pitches, config.strumSpeed);
}
