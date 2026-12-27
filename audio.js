import * as Tone from 'tone';
import { createAudioScheduler } from './audio-scheduler.js';

const config = {
	// (bracketed values are examples, not limits)
	attackNoise: 1.2,    // Noise burst    [0.2, 2]          short/longer and noisier
	baseDampening: 1000, // Cutoff [Hz]    [600, 4000]       darker/bright (string offsets apply)
	resonance: 0.990,    // Feedback       [0.95, 0.995]     shorter/longer (keep below 1)
	release: 0.5,        // Release        [s] [0.1, 1]      faster/slower (stopAudio overrides this)
	bodyFreq: 550,       // Body EQ        [Hz] [300, 1000]  lower/higher mids
	bodyGain: 6,         // Body EQ        [dB] [0, 8]       neutral/stronger
	reverbDecay: 1.4,    // Reverb [s]     [0.5, 3]          shorter/longer
	reverbWet: 0.18,     // Reverb mix     [0, 0.4]          dry/more room (range 0-1)
	strumSpeed: 0.035,   // Strum interval [s] [0.01, 0.08]  faster/slower
	scaleSpeed: 0.3,     // Scale interval [s] [0.15, 0.5]   faster/slower
};

let sound;
let soundReady;
let playbackVersion = 0;
const noteScheduler = createAudioScheduler(() => Tone.immediate());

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
		synth.volume.value = 0; // Volume [dB]  [-12, 0]  quieter/louder (may clip)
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
	playbackVersion++;
	noteScheduler.cancel();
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

async function playPitches(pitches, interval, quick = false) {
	const version = playbackVersion;
	const audio = await getSound();
	if (version !== playbackVersion) return;
	const start = quick ? Tone.immediate() + 0.01 : Tone.now();
	const fadeDuration = quick ? 0.005 : 0.01;
	audio.output.gain.cancelScheduledValues(start);
	audio.output.gain.setValueAtTime(0, start);
	audio.output.gain.linearRampToValueAtTime(1, start + fadeDuration);
	pitches.forEach((pitch, index) => {
		if (pitch === null) return;
		const synth = audio.strings[index % audio.strings.length];
		const time = start + (quick ? fadeDuration : 0.02) + index * interval;
		noteScheduler.schedule(time, scheduledTime =>
			synth.triggerAttack(440 * 2 ** ((pitch - 69) / 12), scheduledTime)
		);
	});
}

export function playScale(pitches) {
	return playPitches(pitches, config.scaleSpeed);
}

export function playChord(pitches) {
	return playPitches(pitches, config.strumSpeed);
}

export function playChordQuick(pitches) {
	return playPitches(pitches, config.strumSpeed, true);
}
