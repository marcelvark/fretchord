import * as Tone from 'tone';
import { playbackPlan, resonantPair } from './audio-notes.js';

const config = {
	// (bracketed values are examples, not limits)
	// (edit volume and lookAhead if audio jitters or drops notes)
	volume: -2,          // String volume [dB]   [-12, 0]         quieter/louder (loud may clip sound)
	lookAhead: 0.05,     // Scheduling ahead [s] [0.05, 0.1]      faster/more reliable audio
	attackNoise: 1.2,    // Noise burst          [0.2, 2]         short/longer and noisier
	baseDampening: 1000, // Cutoff [Hz]          [600, 4000]      darker/bright (string offsets apply)
	resonance: 0.990,    // Feedback             [0.95, 0.995]    shorter/longer (keep below 1)
	release: 0.5,        // Release              [s] [0.1, 1]     faster/slower (stopAudio overrides this)
	bodyFreq: 550,       // Body EQ              [Hz] [300, 1000] lower/higher mids
	bodyGain: 6,         // Body EQ              [dB] [0, 8]      neutral/stronger
	reverbDecay: 1.4,    // Reverb [s]           [0.5, 3]         shorter/longer
	reverbWet: 0.18,     // Reverb mix           [0, 0.4]         dry/more room (range 0-1)
	strumSpeed: 0.035,   // Strum interval [s]   [0.01, 0.08]     faster/slower
	scaleSpeed: 0.3,     // Scale interval [s]   [0.15, 0.5]      faster/slower
	couplingLevel: 0.7,  // Resonator mix        [0, 0.7]         quieter/louder
	couplingDecay: 0.14, // Resonator decay [s]  [0.05, 0.3]      shorter/longer
};

const stringSettings = [
	{ dampOffset: 100, pan: -0.15 },
	{ dampOffset: -400, pan: -0.05 },
	{ dampOffset: 0, pan: 0.05 },
	{ dampOffset: 400, pan: 0.15 }
];

let sound;
let soundReady;

export function unlockAudio() {
	return Tone.start().then(getSound);
}

function createSound() {
	Tone.getContext().lookAhead = config.lookAhead;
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

	const strings = stringSettings.map(({ dampOffset, pan }) => {
		const panner = new Tone.Panner(pan).connect(bodyFilter);
		const synth = new Tone.PluckSynth({
			attackNoise: config.attackNoise,
			dampening: config.baseDampening + dampOffset,
			resonance: config.resonance,
			release: config.release
		}).connect(panner);
		synth.volume.value = config.volume;
		return synth;
	});
	return { output, reverb, strings, bodyFilter, coupling: null };
}

function createCoupling(sound) {
	const output = new Tone.Gain(0).connect(sound.bodyFilter);
	const filter = new Tone.BiquadFilter({
		type: 'bandpass', frequency: 440, Q: 20
	}).connect(output);
	const sends = sound.strings.map(synth => {
		const send = new Tone.Gain(0).connect(filter);
		synth.connect(send);
		return send;
	});
	return { output, filter, sends };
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
	if (sound.coupling) {
		sound.coupling.output.gain.cancelAndHoldAtTime(now);
		sound.coupling.output.gain.linearRampToValueAtTime(0, now + 0.01);
	}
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

async function playPitches(pitches, interval, varied = false, coupling = false) {
	const audio = await getSound();
	const pair = coupling ? resonantPair(pitches) : null;
	if (pair && !audio.coupling) audio.coupling = createCoupling(audio);
	// Schedule the entire sequence on the audio clock, not JavaScript timers.
	const start = Tone.now();
	if (audio.coupling) {
		const now = Tone.immediate();
		const { output, filter, sends } = audio.coupling;
		output.gain.cancelAndHoldAtTime(now);
		output.gain.linearRampToValueAtTime(0, now + 0.01);
		sends.forEach((send, index) => {
			send.gain.cancelScheduledValues(now);
			send.gain.setValueAtTime(pair?.sourceIndex === index ? 1 : 0, now);
		});
		if (pair) {
			filter.frequency.cancelScheduledValues(now);
			filter.Q.cancelScheduledValues(now);
			filter.frequency.setValueAtTime(pair.frequency, start);
			// Approximate the requested -60 dB ring-down time for the band-pass filter.
			filter.Q.setValueAtTime(Math.PI * pair.frequency * config.couplingDecay / Math.log(1000), start);
			output.gain.setValueAtTime(0, start);
			output.gain.linearRampToValueAtTime(config.couplingLevel, start + 0.01);
		}
	}
	audio.output.gain.cancelScheduledValues(start);
	audio.output.gain.setValueAtTime(0, start);
	audio.output.gain.linearRampToValueAtTime(1, start + 0.01);
	playbackPlan(pitches, interval, varied).forEach(note => {
		const synth = audio.strings[note.stringIndex];
		const dampening = (config.baseDampening + stringSettings[note.stringIndex].dampOffset) * note.brightness;
		synth.attackNoise = config.attackNoise * note.attack;
		if (synth.dampening !== dampening) synth.dampening = dampening;
		synth.resonance = Math.min(0.9999, Math.max(0, config.resonance + note.resonance));
		synth.triggerAttack(440 * 2 ** ((note.pitch - 69) / 12), start + 0.02 + note.time);
	});
}

export function playScale(pitches) {
	return playPitches(pitches, config.scaleSpeed);
}

export function playChord(pitches, varied = false) {
	return playPitches(pitches, config.strumSpeed, varied, true);
}
