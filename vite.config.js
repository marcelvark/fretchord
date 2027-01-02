import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function buildLabelPlugin(command) {
	const time = command === 'build'
		? new Date(Date.now() + 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 16)
		: null;
	// year, month-day and time on separate lines, for narrow spaces; development shows the format
	const lines = (time ?? 'YYYY-MM-DD HH:MM').replace('-', '<br>').replace(' ', '<br>');

	return {
		name: 'build-label',
		transformIndexHtml: {
			order: 'pre',
			handler: html => html.replace('%BUILD_LINES%', lines),
		},
	};
}

export default defineConfig(({ command }) => ({
	base: process.env.VITE_BASE || '/fretchord/',

	plugins: [
		buildLabelPlugin(command),
		VitePWA({
			registerType: 'autoUpdate',
			manifest: {
				name: 'Fretchord',
				short_name: 'Fretchord',
				description: 'Ukulele chords and frets',
				theme_color: '#000000',
				background_color: '#A6A0AB',
				display: 'standalone',
				orientation: 'portrait',
				start_url: './',
				scope: './',
				icons: [
					{
						src: './icon.svg',
						sizes: 'any',
						type: 'image/svg+xml',
						purpose: 'maskable',
					},
				],
			},
			workbox: {
				globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
			},
		}),
	],

	build: {
		rollupOptions: {
			input: ['index.html'],
		},
	},
}));
