import { equal, match } from 'node:assert/strict';
import { test } from 'node:test';
import viteConfig from '../vite.config.js';

function renderLabel(command) {
	const config = viteConfig({ command });
	const plugin = config.plugins.find(item => item.name === 'build-label');
	return plugin.transformIndexHtml.handler('%BUILD_LINES%');
}

test('production builds display their CET build time with the year, date and time on separate lines', () => {
	const before = Date.now();
	const label = renderLabel('build');
	const after = Date.now();
	match(label, /^\d{4}<br>\d{2}-\d{2}<br>\d{2}:\d{2}$/);
	const timestamp = Date.parse(label.replace('<br>', '-').replace('<br>', 'T') + 'Z') - 60 * 60 * 1000;
	const earliestMinute = Math.floor(before / 60_000) * 60_000;
	const latestMinute = Math.floor(after / 60_000) * 60_000;
	equal(timestamp >= earliestMinute && timestamp <= latestMinute, true);
});

test('development displays the format instead of a build time', () => {
	equal(renderLabel('serve'), 'YYYY<br>MM-DD<br>HH:MM');
});
