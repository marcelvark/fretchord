import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { chordDragPreview, chordDragMethods } from '../chord-drag.js';

function touchEvent(x, y, identifier = 1) {
	const touch = { identifier, clientX: x, clientY: y };
	return {
		touches: [touch],
		changedTouches: [touch],
		currentTarget: {
			querySelector() {
				return { getBoundingClientRect: () => ({ left: 4, top: 6, width: 70, height: 90 }) };
			}
		},
		prevented: false,
		preventDefault() { this.prevented = true; }
	};
}

function dragSubject(toolbar = 'explore') {
	return {
		...chordDragMethods,
		toolbar,
		touchChordDrag: null,
		pointerChordDrag: null,
		suppressChordClick: false,
		draggedChord: null,
		dragTarget: null,
		target: null,
		drops: [],
		selected: [],
		toggleChord(chord) { this.selected.push(chord.name); },
		chordDragTarget() { return this.target; },
		scrollChordDrag() {},
		clearChordDrag() { this.draggedChord = null; this.dragTarget = null; },
		addMychordsId(id) { this.drops.push({ id, action: 'add' }); },
		removeMychordsChord(id) { this.drops.push({ id, action: 'remove' }); },
		dropChordOnMychords(id) { this.drops.push({ id }); }
	};
}

function pointerEvent(x, y, overrides = {}) {
	const element = touchEvent(x, y).currentTarget;
	let captured = false;
	element.setPointerCapture = () => { captured = true; };
	element.hasPointerCapture = () => captured;
	element.releasePointerCapture = () => { captured = false; };
	return {
		clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse',
		isPrimary: true, button: 0, currentTarget: element, ...overrides
	};
}

test('drag preview uses the diagram bounds and preserves the pointer offset', () => {
	const event = touchEvent(20, 30);
	deepStrictEqual(chordDragPreview(event.currentTarget, event.changedTouches[0], { name: 'C' }), {
		x: 20, y: 30, offsetX: 16, offsetY: 24, width: 70, height: 90, name: 'C'
	});
});

test('mouse movement activates the shared drag and drops without selecting the chord', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'add' } } };
	const start = pointerEvent(10, 10);
	subject.startChordPointer(start, { name: 'C', root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(13, 10));
	equal(subject.draggedChord, null);
	subject.moveChordPointer(pointerEvent(30, 40));
	equal(subject.pointerChordDrag.name, 'C');
	equal(subject.pointerChordDrag.x, 30);
	equal(subject.dragTarget, 'drop:add');
	subject.endChordPointer(pointerEvent(30, 40));
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'add' }]);
	equal(subject.pointerChordDrag, null);
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, []);
	equal(start.currentTarget.hasPointerCapture(), false);
	t.mock.timers.tick(0);
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, ['C']);
});

test('pointer clicks, touch pointers and secondary buttons do not start a drag', () => {
	const subject = dragSubject();
	subject.startChordPointer(pointerEvent(10, 10, { pointerType: 'touch' }), { root: 'C', type: '' });
	subject.startChordPointer(pointerEvent(10, 10, { button: 2 }), { root: 'C', type: '' });
	equal(subject.pointerChordDrag, null);
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.endChordPointer(pointerEvent(10, 10));
	equal(subject.suppressChordClick, false);
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, ['C']);
	deepStrictEqual(subject.drops, []);
});

test('dropping an explorer chord outside the add section does not add it', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(40, 50));
	subject.endChordPointer(pointerEvent(40, 50));
	deepStrictEqual(subject.drops, []);
	equal(subject.dragTarget, null);
});

test('dropping an explorer chord on the remove section removes it', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(40, 50));
	equal(subject.dragTarget, 'drop:remove');
	subject.endChordPointer(pointerEvent(40, 50));
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'remove' }]);
	equal(subject.dragTarget, null);
});

test('cancelling an active pointer drag prevents its drop and following click', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordPointer(pointerEvent(10, 10, { pointerType: 'pen' }), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(40, 50, { pointerType: 'pen' }));
	subject.cancelChordPointer();
	equal(subject.draggedChord, null);
	subject.endChordPointer(pointerEvent(40, 50, { pointerType: 'pen' }));
	deepStrictEqual(subject.drops, []);
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, []);
	equal(subject.pointerChordDrag, null);
});

test('dropping a chord from My chords on the remove section performs the action', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(40, 50));
	equal(subject.dragTarget, 'drop:remove');
	subject.endChordPointer(pointerEvent(40, 50));
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'remove' }]);
	equal(subject.dragTarget, null);
});

test('dragging a chord from My chords near a list edge scrolls until the drag ends', t => {
	const globals = ['document', 'requestAnimationFrame', 'cancelAnimationFrame'];
	const originals = globals.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
	t.after(() => globals.forEach((name, index) => {
		if (originals[index]) Object.defineProperty(globalThis, name, originals[index]);
		else delete globalThis[name];
	}));
	const frames = new Map();
	let nextFrame = 0;
	globalThis.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
	globalThis.cancelAnimationFrame = id => frames.delete(id);
	const container = {
		scrollLeft: 0, scrollTop: 0,
		getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }),
		scrollBy(x, y) { this.scrollLeft += x; this.scrollTop += y; }
	};
	globalThis.document = { getElementById: () => container };
	const subject = dragSubject('mychords');
	subject.scrollChordDrag = chordDragMethods.scrollChordDrag;
	subject.startChordPointer(pointerEvent(40, 50), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(95, 50));
	const [id, frame] = frames.entries().next().value;
	frames.delete(id);
	frame();
	equal(container.scrollLeft, 10);
	equal(frames.size, 1);
	subject.finishChordPointer();
	equal(frames.size, 0);
});

test('touch tap and movement before the hold do not prevent selection or scrolling', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	const end = touchEvent(10, 10);
	subject.endChordTouch(end);
	equal(end.prevented, false);
	equal(subject.draggedChord, null);

	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	const move = touchEvent(10, 30);
	subject.moveChordTouch(move);
	t.mock.timers.tick(400);
	equal(move.prevented, false);
	equal(subject.touchChordDrag, null);
	equal(subject.draggedChord, null);
});

test('disabled chord dragging starts neither a pointer nor a touch drag', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.chordDragDisabled = true;
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(400);
	equal(subject.pointerChordDrag, null);
	equal(subject.touchChordDrag, null);
	equal(subject.draggedChord, null);
});

test('holding and dragging to the toolbar drops the chord and suppresses a tap', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'add' } } };
	subject.startChordTouch(touchEvent(10, 10), { name: 'C', root: 'C', type: '' });
	t.mock.timers.tick(350);
	equal(subject.touchChordDrag.name, 'C');
	equal(subject.touchChordDrag.width, 70);
	equal(subject.touchChordDrag.height, 90);
	equal(subject.touchChordDrag.offsetX, 6);
	equal(subject.touchChordDrag.offsetY, 4);

	const move = touchEvent(40, 50);
	subject.moveChordTouch(move);
	equal(move.prevented, true);
	equal(subject.touchChordDrag.x, 40);
	equal(subject.touchChordDrag.y, 50);
	equal(subject.dragTarget, 'drop:add');
	const end = touchEvent(40, 50);
	subject.endChordTouch(end);
	equal(end.prevented, true);
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'add' }]);
	equal(subject.touchChordDrag, null);
	equal(subject.draggedChord, null);
});

test('releasing a held chord without moving suppresses the following click', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(350);
	subject.endChordTouch(touchEvent(10, 10));
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, []);
	t.mock.timers.tick(0);
	subject.clickChord({ name: 'C' });
	deepStrictEqual(subject.selected, ['C']);
});

test('touch dragging a chord from My chords onto another chord reuses reorder handling', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	const target = { dataset: { chordId: '2:m' } };
	subject.target = { type: 'chord', element: target };
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(350);
	subject.moveChordTouch(touchEvent(100, 50));
	equal(subject.dragTarget, '2:m');
	subject.endChordTouch(touchEvent(100, 50));
	deepStrictEqual(subject.drops, [{ id: '2:m' }]);
});

test('dragging over the same chord does not highlight it as a reorder target', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	subject.target = { type: 'chord', element: { dataset: { chordId: '0:' } } };
	subject.startChordPointer(pointerEvent(10, 10), { root: 'C', type: '' });
	subject.moveChordPointer(pointerEvent(40, 50));
	equal(subject.dragTarget, null);
	subject.endChordPointer(pointerEvent(40, 50));
});

test('touch dragging an explorer chord onto the remove section removes it', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject();
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(350);
	subject.moveChordTouch(touchEvent(40, 50));
	equal(subject.dragTarget, 'drop:remove');
	subject.endChordTouch(touchEvent(40, 50));
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'remove' }]);
	equal(subject.dragTarget, null);
});

test('touch dragging a chord from My chords onto the remove section performs the action', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(350);
	subject.moveChordTouch(touchEvent(40, 50));
	equal(subject.dragTarget, 'drop:remove');
	subject.endChordTouch(touchEvent(40, 50));
	deepStrictEqual(subject.drops, [{ id: '0:', action: 'remove' }]);
	equal(subject.dragTarget, null);
});

test('cancelling a touch drag clears its state without dropping', t => {
	t.mock.timers.enable({ apis: ['setTimeout'] });
	const subject = dragSubject('mychords');
	subject.target = { type: 'drop-section', element: { dataset: { dropAction: 'remove' } } };
	subject.startChordTouch(touchEvent(10, 10), { root: 'C', type: '' });
	t.mock.timers.tick(350);
	subject.moveChordTouch(touchEvent(40, 50));
	subject.cancelChordTouch();
	deepStrictEqual(subject.drops, []);
	equal(subject.touchChordDrag, null);
	equal(subject.draggedChord, null);
	equal(subject.dragTarget, null);
});
