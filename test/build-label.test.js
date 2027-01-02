import { equal, match } from 'node:assert/strict';
import { test } from 'node:test';
import viteConfig from '../vite.config.js';

function renderLabel(command) {
	const config = viteConfig({ command });
	const plugin = config.plugins.find(item => item.name === 'build-label');
	return plugin.transformIndexHtml.handler('<span>%BUILD_LABEL%</span>');
}

test('production builds display their CET build time without a timezone suffix', () => {
	const before = Date.now();
	const html = renderLabel('build');
	const after = Date.now();
	match(html, /^<span>Build \d{4}-\d{2}-\d{2} \d{2}:\d{2}<\/span>$/);
	const timestamp = Date.parse(html.slice(12, -7).replace(' ', 'T') + 'Z') - 60 * 60 * 1000;
	const earliestMinute = Math.floor(before / 60_000) * 60_000;
	const latestMinute = Math.floor(after / 60_000) * 60_000;
	equal(timestamp >= earliestMinute && timestamp <= latestMinute, true);
});

test('development displays a development label instead of a build time', () => {
	equal(renderLabel('serve'), '<span>DEVELOPMENT</span>');
});
