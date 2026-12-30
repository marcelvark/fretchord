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

let nextRoom;
let playing = null;
let stops = 0;
// Tone cannot cancel a queued pluck, so a stopped set of strings stays muted
// until its last attack has passed, and only then gets reused.
const voices = [];

export function unlockAudio() {
	return Tone.start().then(getRoom);
}

// A reverb cannot be cleared, so every preview gets its own and discards it when stopped.
function createRoom() {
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
	const nodes = [bodyFilter, bodyEQ, reverb, output];
	return reverb.ready.then(
		() => ({ input: bodyFilter, output, nodes }),
		error => {
			nodes.forEach(node => node.dispose());
			throw error;
		}
	);
}

function createVoice() {
	const bus = new Tone.Gain(0);
	const strings = stringSettings.map(({ dampOffset, pan }) => {
		const panner = new Tone.Panner(pan).connect(bus);
		const synth = new Tone.PluckSynth({
			attackNoise: config.attackNoise,
			dampening: config.baseDampening + dampOffset,
			resonance: config.resonance,
			release: config.release
		}).connect(panner);
		synth.volume.value = config.volume;
		return synth;
	});
	return { bus, strings, coupling: null, busyUntil: 0 };
}

function createCoupling(voice) {
	const output = new Tone.Gain(0).connect(voice.bus);
	const filter = new Tone.BiquadFilter({
		type: 'bandpass', frequency: 440, Q: 20
	}).connect(output);
	const sends = voice.strings.map(synth => {
		const send = new Tone.Gain(0).connect(filter);
		synth.connect(send);
		return send;
	});
	return { output, filter, sends };
}

function getRoom() {
	if (!nextRoom) {
		Tone.getContext().lookAhead = config.lookAhead;
		nextRoom = createRoom().catch(error => {
			nextRoom = null;
			throw error;
		});
	}
	return nextRoom;
}

function releaseStrings(voice, time) {
	for (const synth of voice.strings) {
		const release = synth.release;
		synth.release = 0.01;
		synth.triggerRelease(time);
		synth.release = release;
	}
}

export function stopAudio() {
	stops++;
	if (!playing) return;
	const { room, voice } = playing;
	playing = null;
	const now = Tone.immediate();
	for (const { gain } of [room.output, voice.bus]) {
		gain.cancelAndHoldAtTime(now);
		gain.linearRampToValueAtTime(0, now + 0.01);
	}
	releaseStrings(voice, now);
	// Keep these strings out of the next preview until the fade has finished.
	voice.busyUntil = Math.max(voice.busyUntil, now + 0.02);
	setTimeout(() => room.nodes.forEach(node => node.dispose()), 50);
}

function takeVoice() {
	const now = Tone.immediate();
	let voice = voices.find(voice => voice.busyUntil < now);
	if (!voice) {
		voice = createVoice();
		voices.push(voice);
	}
	// Silence any ringing left over from muted attacks before unmuting.
	releaseStrings(voice, now);
	return voice;
}

async function playPitches(pitches, interval, varied = false, coupling = false) {
	stopAudio();
	const request = stops;
	const room = await getRoom();
	if (request !== stops) return;
	nextRoom = null;
	getRoom().catch(error => console.error('Unable to prepare reverb:', error));
	const pair = coupling ? resonantPair(pitches) : null;
	const voice = takeVoice();
	voice.bus.disconnect();
	voice.bus.connect(room.input);
	playing = { room, voice };
	if (pair && !voice.coupling) voice.coupling = createCoupling(voice);
	// Schedule the entire sequence on the audio clock, not JavaScript timers.
	const start = Tone.now();
	const now = Tone.immediate();
	voice.bus.gain.cancelScheduledValues(now);
	voice.bus.gain.setValueAtTime(0, now);
	voice.bus.gain.setValueAtTime(0, start);
	voice.bus.gain.linearRampToValueAtTime(1, start + 0.01);
	if (voice.coupling) {
		const { output, filter, sends } = voice.coupling;
		output.gain.cancelScheduledValues(now);
		output.gain.setValueAtTime(0, now);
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
	playbackPlan(pitches, interval, varied).forEach(note => {
		const synth = voice.strings[note.stringIndex];
		voice.busyUntil = Math.max(voice.busyUntil, start + note.time + 0.1);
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
