import { CHORD_DIAGRAM_ROWS } from './chords.js';

const PREFERRED_FIRST_FRETS = [3, 5, 7];

/*
	Lays out a chord shape (one fret per string, -1 muted, 0 open) as a grid of
	CHORD_DIAGRAM_ROWS rows. Row 0 is the header row: it shows muted and open
	strings, and represents fret `firstFret`. Row N represents fret `firstFret + N`.

	Cell kinds: 'mute', 'open', 'dot', 'empty'.
*/
export function layoutDiagram(shape) {
	const fretted = shape.filter(fret => fret > 0);
	const highest = fretted.length ? Math.max(...fretted) : 0;
	const lowest = fretted.length ? Math.min(...fretted) : 0;

	let firstFret = 0;
	if (highest >= CHORD_DIAGRAM_ROWS) {
		const minimum = highest - CHORD_DIAGRAM_ROWS + 1;
		// Without a preferred fret that fits, start at the lowest fretted note.
		firstFret = PREFERRED_FIRST_FRETS.find(fret => fret >= minimum && fret <= lowest) ?? lowest;
	}

	const rows = Array.from({ length: CHORD_DIAGRAM_ROWS }, (_, row) =>
		shape.map(fret => {
			if (row === 0 && fret === -1) return 'mute';
			if (row === 0 && fret === 0) return 'open';
			return fret > 0 && fret === firstFret + row ? 'dot' : 'empty';
		})
	);

	return { firstFret, rows };
}

const ASCII_CELLS = { mute: 'x', open: 'o', dot: '*' };
const fretLabel = fret => fret === 12 ? 0 : fret;

export function renderAscii(name, shape) {
	const { firstFret, rows } = layoutDiagram(shape);
	const emptyHeader = firstFret === 0 ? '-' : '.';

	const lines = rows.map((cells, row) =>
		cells.map(cell => ASCII_CELLS[cell] ?? (row === 0 ? emptyHeader : '.')).join('') +
		(row === 0 && firstFret > 0 ? fretLabel(firstFret) : '')
	);

	return [name, ...lines].join('\n');
}

// SVG units: one cell is 1x1; the fret number sits right of the string columns.
const LABEL_GAP = 0.2;
const DIGIT_WIDTH = 0.5;
const DOT_RADIUS = 0.3;
const OPEN_RADIUS = 0.25;
const MUTE_SIZE = 0.2;

/*
	Renders a diagram as an SVG string. `tones` holds, per string, the chord tone
	index (0-3) used for the note0..note3 classes, or undefined for no tone.
*/
export function renderSvg(shape, tones = []) {
	const { firstFret, rows } = layoutDiagram(shape);
	const columns = shape.length;
	const rowCount = rows.length;
	const toneClass = column => Number.isInteger(tones[column]) && tones[column] >= 0 && tones[column] <= 3
		? ` note${tones[column]}`
		: '';

	const parts = [
		`<rect class="bg" width="${columns}" height="${rowCount}"/>`,
		firstFret === 0 ? `<rect class="zero" width="${columns}" height="1"/>` : '',
		`<path class="grid" d="${Array.from({ length: rowCount - 1 }, (_, i) => `M0 ${i + 1}H${columns}`).join('')}"/>`
	];

	rows.forEach((cells, row) => cells.forEach((cell, column) => {
		const x = column + 0.5;
		const y = row + 0.5;

		if (cell === 'dot') {
			parts.push(`<circle class="down${toneClass(column)}" cx="${x}" cy="${y}" r="${DOT_RADIUS}"/>`);
		} else if (cell === 'open') {
			parts.push(`<circle class="open${toneClass(column)}" cx="${x}" cy="${y}" r="${OPEN_RADIUS}"/>`);
		} else if (cell === 'mute') {
			const near = MUTE_SIZE;
			parts.push(`<path class="mute" d="M${x - near} ${y - near}L${x + near} ${y + near}M${x + near} ${y - near}L${x - near} ${y + near}"/>`);
		}
	}));

	if (firstFret > 0) {
		parts.push(`<text class="fret-number" x="${columns + LABEL_GAP}" y="0.5">${fretLabel(firstFret)}</text>`);
	}

	const width = columns + (LABEL_GAP + DIGIT_WIDTH);
	return `<svg viewBox="0 0 ${width} ${rowCount}" preserveAspectRatio="xMinYMin meet" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
}
