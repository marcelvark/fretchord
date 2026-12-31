import { CHORD_DIAGRAM_ROWS, CHORD_MAX_FRET } from './chords.js';

/*
	Lays out a chord shape (one fret per string, -1 muted, 0 open) as a grid of
	CHORD_DIAGRAM_ROWS rows. Row 0 shows muted and open strings. For shifted
	diagrams, row 1 represents `firstFret`; otherwise row 1 represents fret 1.

	Cell kinds: 'mute', 'open', 'dot', 'empty'.
*/
export function layoutDiagram(shape) {
	if (shape.some(fret => !Number.isInteger(fret) || fret < -1 || fret > CHORD_MAX_FRET)) {
		throw new RangeError(`Chord frets must be integers between -1 and ${CHORD_MAX_FRET}`);
	}

	const fretted = shape.filter(fret => fret > 0);
	const highest = fretted.length ? Math.max(...fretted) : 0;
	const lowest = fretted.length ? Math.min(...fretted) : 0;
	const frettedRows = CHORD_DIAGRAM_ROWS - 1;
	const lastFirstFret = CHORD_MAX_FRET - frettedRows + 1;

	const firstFret = highest >= CHORD_DIAGRAM_ROWS ? Math.min(lowest, lastFirstFret) : 0;

	const rows = Array.from({ length: CHORD_DIAGRAM_ROWS }, (_, row) =>
		shape.map(fret => {
			if (row === 0 && fret === -1) return 'mute';
			if (row === 0 && fret === 0) return 'open';
			return row > 0 && fret > 0 && fret === (firstFret || 1) + row - 1 ? 'dot' : 'empty';
		})
	);

	return { firstFret, rows };
}

const ASCII_CELLS = { mute: 'x', open: 'o', dot: '*' };

export function renderAscii(name, shape) {
	const { firstFret, rows } = layoutDiagram(shape);
	const emptyHeader = firstFret === 0 ? '-' : '.';

	const lines = rows.map((cells, row) =>
		cells.map(cell => ASCII_CELLS[cell] ?? (row === 0 ? emptyHeader : '.')).join('') +
		(row === 1 && firstFret > 0 ? firstFret : '')
	);

	return [name, ...lines].join('\n');
}

// SVG units: one cell is 1x1; the fret number sits right of the string columns.
const LABEL_GAP = 0.1;
const LABEL_WIDTH = 0.7;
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
		parts.push(`<text class="fret-number" x="${columns + LABEL_GAP}" y="1.5">${firstFret}</text>`);
	}

	const width = columns + LABEL_GAP + LABEL_WIDTH;
	return `<svg viewBox="0 0 ${width} ${rowCount}" preserveAspectRatio="xMinYMin meet" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
}
