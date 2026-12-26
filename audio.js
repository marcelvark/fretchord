import * as Tone from 'tone';
import { sympatheticPitches } from './audio-notes.js';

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
	scaleSpeed: 0.3,
	sympatheticVolume: -24,
	sympatheticResonance: 0.998
};

let activeSound;

export function unlockAudio() {
	return Tone.start();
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

	const panners = [];
	const strings = [
		{ dampOffset: 100, pan: -0.15 },
		{ dampOffset: -400, pan: -0.05 },
		{ dampOffset: 0, pan: 0.05 },
		{ dampOffset: 400, pan: 0.15 }
	].map(({ dampOffset, pan }) => {
		const panner = new Tone.Panner(pan).connect(bodyFilter);
		panners.push(panner);
		const synth = new Tone.PluckSynth({
			attackNoise: config.attackNoise,
			dampening: config.baseDampening + dampOffset,
			resonance: config.resonance,
			release: config.release
		}).connect(panner);
		synth.volume.value = -6;
		return synth;
	});
	const sympatheticStrings = [
		{ pan: -0.15 },
		{ pan: -0.05 },
		{ pan: 0.05 },
		{ pan: 0.15 }
	].map(({ pan }) => {
		const panner = new Tone.Panner(pan).connect(bodyFilter);
		panners.push(panner);
		const synth = new Tone.PluckSynth({
			attackNoise: config.attackNoise,
			dampening: config.baseDampening,
			resonance: config.sympatheticResonance,
			release: config.release
		}).connect(panner);
		synth.volume.value = config.sympatheticVolume;
		return synth;
	});

	return { output, bodyFilter, bodyEQ, reverb, panners, strings, sympatheticStrings };
}

export function stopAudio() {
	if (!activeSound) return;
	const sound = activeSound;
	activeSound = null;
	const now = Tone.immediate();
	sound.output.gain.setValueAtTime(1, now);
	sound.output.gain.linearRampToValueAtTime(0, now + 0.01);
	setTimeout(() => {
		for (const node of [...sound.strings, ...sound.sympatheticStrings, ...sound.panners, sound.bodyFilter, sound.bodyEQ, sound.reverb, sound.output]) {
			node.dispose();
		}
	}, 50);
}

function playPitches(pitches, interval, resonance = false) {
	stopAudio();
	const sound = createSound();
	activeSound = sound;
	// Schedule the entire sequence on the audio clock, not JavaScript timers.
	const start = Tone.now();
	pitches.forEach((pitch, index) => {
		if (pitch === null) return;
		const synth = sound.strings[index % sound.strings.length];
		synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12), start + index * interval);
	});
	if (resonance) {
		sympatheticPitches(pitches).forEach((pitch, index) => {
			const synth = sound.sympatheticStrings[index % sound.sympatheticStrings.length];
			synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12), start + index * interval + 0.02);
		});
	}
}

export function playScale(pitches) {
	playPitches(pitches, config.scaleSpeed);
}

export function playChord(pitches, resonance = false) {
	playPitches(pitches, config.strumSpeed, resonance);
}
