import { equal } from 'node:assert/strict';
import { test } from 'node:test';
import { registerHold } from '../hold.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function event(type, properties = {}) {
	const result = new Event(type, { cancelable: true });
	Object.assign(result, properties);
	return result;
}

test('holds preview without selecting, stop on release, and cancel on movement', async () => {
	const previousWindow = globalThis.window;
	const previousDocument = globalThis.document;
	globalThis.window = new EventTarget();
	globalThis.document = new EventTarget();
	try {
		let directive;
		let previews = 0;
		let stops = 0;
		let selections = 0;
		registerHold({ directive: (_name, callback) => { directive = callback; } }, {
			unlock: () => Promise.resolve(),
			stop: () => { stops++; }
		});
		const element = new EventTarget();
		let cleanup;
		directive(element, { expression: 'preview' }, {
			evaluateLater: () => () => { previews++; },
			cleanup: callback => { cleanup = callback; }
		});
		element.addEventListener('click', () => { selections++; });
		const down = () => element.dispatchEvent(event('pointerdown', {
			isPrimary: true, button: 0, pointerId: 1, clientX: 0, clientY: 0
		}));
		const up = () => window.dispatchEvent(event('pointerup', { pointerId: 1 }));

		down();
		up();
		element.dispatchEvent(event('click'));
		equal(selections, 1);
		equal(previews, 0);

		down();
		await wait(500);
		equal(previews, 1);
		up();
		element.dispatchEvent(event('click'));
		equal(selections, 1);
		equal(stops, 1);

		down();
		window.dispatchEvent(event('pointermove', { pointerId: 1, clientX: 11, clientY: 0 }));
		await wait(500);
		equal(previews, 1);

		down();
		await wait(500);
		window.dispatchEvent(event('pointermove', { pointerId: 1, clientX: 11, clientY: 0 }));
		equal(stops, 2);
		await wait(10);
		up();
		element.dispatchEvent(event('click'));
		equal(selections, 1);

		element.dispatchEvent(event('keydown', { key: 'p', repeat: false }));
		await wait(500);
		equal(previews, 3);
		window.dispatchEvent(event('keyup', { key: 'p' }));
		equal(stops, 3);
		cleanup();
	} finally {
		globalThis.window = previousWindow;
		globalThis.document = previousDocument;
	}
});

test('a released hold does not play if audio unlock is still pending', async () => {
	const previousWindow = globalThis.window;
	const previousDocument = globalThis.document;
	globalThis.window = new EventTarget();
	globalThis.document = new EventTarget();
	try {
		let directive;
		let resolveUnlock;
		let previews = 0;
		registerHold({ directive: (_name, callback) => { directive = callback; } }, {
			unlock: () => new Promise(resolve => { resolveUnlock = resolve; }),
			stop: () => {}
		});
		const element = new EventTarget();
		directive(element, { expression: 'preview' }, {
			evaluateLater: () => () => { previews++; },
			cleanup: () => {}
		});
		element.dispatchEvent(event('pointerdown', {
			isPrimary: true, button: 0, pointerId: 1, clientX: 0, clientY: 0
		}));
		await wait(500);
		window.dispatchEvent(event('pointerup', { pointerId: 1 }));
		const click = event('click');
		element.dispatchEvent(click);
		equal(click.defaultPrevented, true);
		resolveUnlock();
		await wait(0);
		equal(previews, 0);
	} finally {
		globalThis.window = previousWindow;
		globalThis.document = previousDocument;
	}
});
