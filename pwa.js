export function watchPwaDisplayMode(window, showWelcomeOnLocalhost = false) {
	const displayMode = window.matchMedia(
		'(display-mode: standalone), (display-mode: fullscreen), ' +
		'(display-mode: minimal-ui), (display-mode: window-controls-overlay)'
	);
	const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
	window.document.documentElement.classList.toggle('local-app', isLocalhost && !showWelcomeOnLocalhost);

	const update = () => {
		window.document.documentElement.classList.toggle(
			'pwa', displayMode.matches || window.navigator.standalone === true
		);
	};

	displayMode.addEventListener('change', update);
	update();
	return displayMode;
}

export function isPortraitLayout(window, viewportIsPortrait) {
	const root = window.document.documentElement;
	const layout = root.dataset.browserLayout ?? 'auto';
	if (!['auto', 'portrait', 'landscape'].includes(layout)) {
		throw new Error(`Invalid browser layout: ${layout}`);
	}

	const browserPage = !root.classList.contains('pwa') && !root.classList.contains('local-app');
	return browserPage && layout !== 'auto' ? layout === 'portrait' : viewportIsPortrait;
}
