const HOLD_DELAY = 450;
const MOVE_LIMIT = 10;

export function registerHold(Alpine, { unlock, stop }) {
	let activeFinish;
	Alpine.directive('hold', (element, { expression }, { evaluateLater, cleanup }) => {
		const evaluate = evaluateLater(expression);
		let gesture;
		let suppressClick = false;
		let clearClickTimer;

		function finish() {
			if (!gesture) return;
			clearTimeout(gesture.timer);
			gesture.controller.abort();
			if (gesture.playing) stop();
			if (gesture.held && gesture.pointer) {
				suppressClick = true;
				clearTimeout(clearClickTimer);
				clearClickTimer = setTimeout(() => { suppressClick = false; }, 0);
			}
			gesture = null;
			if (activeFinish === finish) activeFinish = null;
		}

		function begin(pointer, event) {
			if (gesture) return;
			activeFinish?.();
			activeFinish = finish;
			const controller = new AbortController();
			const current = { controller, pointer, held: false, playing: false };
			gesture = current;
			const ready = unlock().catch(error => {
				console.error('Unable to start audio:', error);
				return false;
			});
			current.timer = setTimeout(async () => {
				current.held = true;
				if (await ready === false || gesture !== current || current.cancelled) return;
				current.playing = true;
				evaluate(() => {});
			}, HOLD_DELAY);

			const options = { signal: controller.signal };
			if (pointer) {
				window.addEventListener('pointermove', move => {
					if (move.pointerId === event.pointerId &&
						Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) > MOVE_LIMIT) {
						if (!current.held) {
							finish();
						} else if (!current.cancelled) {
							current.cancelled = true;
							if (current.playing) stop();
							current.playing = false;
						}
					}
				}, options);
				for (const type of ['pointerup', 'pointercancel']) {
					window.addEventListener(type, end => {
						if (end.pointerId === event.pointerId) finish();
					}, options);
				}
			} else {
				window.addEventListener('keyup', end => {
					if (end.key.toLowerCase() === 'p') finish();
				}, options);
				element.addEventListener('blur', finish, options);
			}
			window.addEventListener('blur', finish, options);
			document.addEventListener('visibilitychange', () => {
				if (document.hidden) finish();
			}, options);
		}

		const onPointerDown = event => {
			if (event.isPrimary && event.button === 0) begin(true, event);
		};
		const onKeyDown = event => {
			if (event.key.toLowerCase() === 'p' && !event.repeat && !event.altKey &&
				!event.ctrlKey && !event.metaKey) {
				event.preventDefault();
				begin(false, event);
			}
		};
		const onClick = event => {
			if (suppressClick) {
				event.preventDefault();
				event.stopImmediatePropagation();
				suppressClick = false;
			}
		};
		const onContextMenu = event => {
			if (gesture?.held) event.preventDefault();
		};
		element.addEventListener('pointerdown', onPointerDown);
		element.addEventListener('keydown', onKeyDown);
		element.addEventListener('click', onClick, true);
		element.addEventListener('contextmenu', onContextMenu);
		cleanup(() => {
			finish();
			clearTimeout(clearClickTimer);
			element.removeEventListener('pointerdown', onPointerDown);
			element.removeEventListener('keydown', onKeyDown);
			element.removeEventListener('click', onClick, true);
			element.removeEventListener('contextmenu', onContextMenu);
		});
	});
}
