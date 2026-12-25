import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
	base: process.env.VITE_BASE || '/fretchord/',

	plugins: [
		VitePWA({
			registerType: 'autoUpdate',
			manifest: {
				name: 'Fretchord',
				short_name: 'Fretchord',
				description: 'Ukulele chords and frets',
				theme_color: '#000000',
				background_color: '#A6A0AB',
				display: 'standalone',
				orientation: 'any',
				start_url: './',
				scope: './',
				icons: [
					{
						src: './favicon.svg',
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
});
