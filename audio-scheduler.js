export function createAudioScheduler(now) {
	const pending = new Set();
	const leadTime = 0.01;

	return {
		schedule(time, play) {
			const delay = Math.max(0, (time - now() - leadTime) * 1000);
			const timer = setTimeout(() => {
				pending.delete(timer);
				try {
					play(Math.max(time, now() + 0.003));
				} catch (error) {
					console.error('Unable to play notes:', error);
				}
			}, delay);
			pending.add(timer);
		},

		cancel() {
			for (const timer of pending) clearTimeout(timer);
			pending.clear();
		}
	};
}
