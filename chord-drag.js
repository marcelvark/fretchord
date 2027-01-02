import { chordId } from './mychords.js';

export function chordDragPreview(element, point, chord) {
	const diagram = element.querySelector('.diagram').getBoundingClientRect();
	return {
		x: point.clientX,
		y: point.clientY,
		offsetX: point.clientX - diagram.left,
		offsetY: point.clientY - diagram.top,
		width: diagram.width,
		height: diagram.height,
		name: chord.name
	};
}

export const chordDragMethods = {
	createChordDrag(element, point, chord) {
		return {
			startX: point.clientX,
			startY: point.clientY,
			...chordDragPreview(element, point, chord),
			id: chordId(chord),
			source: this.toolbar === 'mychords' ? 'mychords' : 'explore',
			active: false
		};
	},

	activateChordDrag(drag) {
		drag.active = true;
		this.draggedChord = { id: drag.id, source: drag.source };
	},

	chordDragTarget(point) {
		const element = document.elementFromPoint(point.clientX, point.clientY);
		if (!element) return null;
		const section = element.closest('nav.drop-toolbar [data-drop-action]');
		if (section) return { type: 'drop-section', element: section };
		const chord = element.closest('#chords .chord');
		if (chord && this.toolbar === 'mychords') return { type: 'chord', element: chord };
		return null;
	},

	moveActiveChordDrag(drag, point) {
		drag.x = point.clientX;
		drag.y = point.clientY;
		const target = this.chordDragTarget(point);
		const targetId = target?.type === 'chord' ? target.element.dataset.chordId : null;
		this.dragTarget = target?.type === 'drop-section' ? `drop:${target.element.dataset.dropAction}`
			: targetId === drag.id ? null : targetId;
		if (drag.source === 'mychords') this.scrollChordDrag(drag);
	},

	scrollChordDrag(drag) {
		if (drag.scrollFrame != null) return;
		drag.scrollFrame = requestAnimationFrame(() => {
			drag.scrollFrame = null;
			if (!drag.active) return;

			const container = document.getElementById('chords');
			const rect = container.getBoundingClientRect();
			if (drag.x < rect.left || drag.x >= rect.right || drag.y < rect.top || drag.y >= rect.bottom) return;

			const edge = Math.min(40, rect.width / 4, rect.height / 4);
			const amount = (position, start, end) =>
				position < start + edge ? -10 : position > end - edge ? 10 : 0;
			const x = amount(drag.x, rect.left, rect.right);
			const y = amount(drag.y, rect.top, rect.bottom);
			const previousX = container.scrollLeft;
			const previousY = container.scrollTop;
			container.scrollBy(x, y);
			if (container.scrollLeft !== previousX || container.scrollTop !== previousY) {
				this.moveActiveChordDrag(drag, { clientX: drag.x, clientY: drag.y });
			}
		});
	},

	dropActiveChordDrag(point) {
		const target = this.chordDragTarget(point);
		if (target?.type === 'drop-section') {
			if (target.element.dataset.dropAction === 'add' && this.draggedChord?.source === 'explore') {
				this.addMychordsId(this.draggedChord.id);
			} else if (target.element.dataset.dropAction === 'remove' && this.draggedChord &&
				(this.draggedChord.source === 'explore' || (this.toolbar === 'mychords' && this.draggedChord.source === 'mychords'))) {
				this.removeMychordsChord(this.draggedChord.id);
			} else {
				console.error('Unable to handle chord drop action:', target.element.dataset.dropAction);
			}
		} else if (target?.type === 'chord') {
			this.dropChordOnMychords(target.element.dataset.chordId);
		}
	},

	clearChordDrag() {
		this.draggedChord = null;
		this.dragTarget = null;
	},

	stopChordDrag(drag) {
		drag.active = false;
		if (drag.scrollFrame != null) cancelAnimationFrame(drag.scrollFrame);
		this.clearChordDrag();
	},

	startChordPointer(event, chord) {
		if (this.chordDragDisabled || event.pointerType === 'touch' || !event.isPrimary || event.button !== 0 ||
			this.pointerChordDrag || this.touchChordDrag) return;
		this.pointerChordDrag = {
			...this.createChordDrag(event.currentTarget, event, chord),
			pointerId: event.pointerId,
			element: event.currentTarget,
			cancelled: false
		};
		event.currentTarget.setPointerCapture(event.pointerId);
	},

	moveChordPointer(event) {
		const drag = this.pointerChordDrag;
		if (!drag || drag.pointerId !== event.pointerId || drag.cancelled) return;
		if (!drag.active) {
			if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
			this.activateChordDrag(drag);
		}
		this.moveActiveChordDrag(drag, event);
	},

	clickChord(chord, element) {
		if (!this.suppressChordClick) this.toggleChord(chord, element);
	},

	suppressNextChordClick() {
		this.suppressChordClick = true;
		// The click that ends a drag follows the release before this timer runs.
		setTimeout(() => { this.suppressChordClick = false; }, 0);
	},

	endChordPointer(event) {
		const drag = this.pointerChordDrag;
		if (!drag || drag.pointerId !== event.pointerId) return;
		if (drag.active || drag.cancelled) {
			this.suppressNextChordClick();
			if (drag.active) this.dropActiveChordDrag(event);
		}
		this.finishChordPointer();
	},

	cancelChordPointer() {
		const drag = this.pointerChordDrag;
		if (!drag) return;
		if (drag.active) {
			drag.cancelled = true;
			this.stopChordDrag(drag);
		} else if (!drag.cancelled) {
			this.finishChordPointer();
		}
	},

	finishChordPointer() {
		const drag = this.pointerChordDrag;
		if (!drag) return;
		this.pointerChordDrag = null;
		if (drag.element.hasPointerCapture(drag.pointerId)) {
			drag.element.releasePointerCapture(drag.pointerId);
		}
		this.stopChordDrag(drag);
	},

	startChordTouch(event, chord) {
		if (this.chordDragDisabled || this.pointerChordDrag) return;
		if (event.touches.length !== 1 || this.touchChordDrag) {
			this.cancelChordTouch();
			return;
		}

		const touch = event.changedTouches[0];
		this.touchChordDrag = {
			...this.createChordDrag(event.currentTarget, touch, chord),
			identifier: touch.identifier,
			timer: null
		};
		this.touchChordDrag.timer = setTimeout(() => {
			if (!this.touchChordDrag || this.touchChordDrag.identifier !== touch.identifier) return;
			this.activateChordDrag(this.touchChordDrag);
		}, 350);
	},

	moveChordTouch(event) {
		const drag = this.touchChordDrag;
		if (!drag) return;
		const touch = Array.from(event.changedTouches).find(item => item.identifier === drag.identifier);
		if (!touch) return;

		if (!drag.active) {
			if (Math.hypot(touch.clientX - drag.startX, touch.clientY - drag.startY) > 10) {
				this.cancelChordTouch();
				return;
			}
			drag.x = touch.clientX;
			drag.y = touch.clientY;
			return;
		}

		event.preventDefault();
		this.moveActiveChordDrag(drag, touch);
	},

	endChordTouch(event) {
		const drag = this.touchChordDrag;
		if (!drag) return;
		const touch = Array.from(event.changedTouches).find(item => item.identifier === drag.identifier);
		if (!touch) return;

		if (drag.active) {
			event.preventDefault();
			this.suppressNextChordClick();
			this.dropActiveChordDrag(touch);
		}
		this.cancelChordTouch();
	},

	cancelChordTouch() {
		const drag = this.touchChordDrag;
		if (!drag) return;
		clearTimeout(drag.timer);
		this.touchChordDrag = null;
		this.stopChordDrag(drag);
	}
};
