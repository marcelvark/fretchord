import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { createAudioScheduler } from '../audio-scheduler.js';

test('notes are scheduled shortly ahead on the audio clock', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	let now = 1;
	const scheduler = createAudioScheduler(() => now);
	const played = [];
	scheduler.schedule(1.1, time => played.push(time));
	t.mock.timers.tick(89);
	deepStrictEqual(played, []);
	now = 1.09;
	t.mock.timers.tick(2);
	deepStrictEqual(played, [1.1]);
});

test('cancel prevents pending notes from playing', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const scheduler = createAudioScheduler(() => 1);
	let played = false;
	scheduler.schedule(1.2, () => { played = true; });
	scheduler.cancel();
	t.mock.timers.tick(300);
	equal(played, false);
});

test('a quick preview can replace notes scheduled by a slower preview', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	let now = 1;
	const scheduler = createAudioScheduler(() => now);
	const played = [];
	scheduler.schedule(1.12, () => played.push('old'));
	scheduler.cancel();
	scheduler.schedule(1.015, () => played.push('quick'));
	now = 1.005;
	t.mock.timers.tick(10);
	deepStrictEqual(played, ['quick']);
	t.mock.timers.tick(200);
	deepStrictEqual(played, ['quick']);
});

test('late callbacks still schedule slightly ahead', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	let now = 1;
	const scheduler = createAudioScheduler(() => now);
	let playedAt;
	scheduler.schedule(1.1, time => { playedAt = time; });
	now = 1.2;
	t.mock.timers.tick(100);
	ok(Math.abs(playedAt - 1.203) < 1e-9);
});
