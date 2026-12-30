import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { layoutDiagram, renderAscii, renderSvg } from '../diagram.js';

test('unshifted diagrams show open and muted strings on the first row', () => {
  equal(renderAscii('Em', [0, 4, 3, 2]), 'Em\no---\n....\n...*\n..*.\n.*..\n....');
  equal(renderAscii('X', [-1, 0, 1, 2]), 'X\nxo--\n..*.\n...*\n....\n....\n....');
});

test('shifted diagrams start at the lowest fretted note and label the second row', () => {
  equal(renderAscii('Em9', [0, 6, 0, 5]), 'Em9\no.o.\n...*5\n.*..\n....\n....\n....');
  equal(renderAscii('Cm9', [5, 3, 6, 5]), 'Cm9\n....\n.*..3\n....\n*..*\n..*.\n....');
  equal(renderAscii('Cm9', [7, 0, 6, 6]), 'Cm9\n.o..\n..**6\n*...\n....\n....\n....');
});

test('shifted diagrams retain all five fretted rows', () => {
  equal(renderAscii('Abm9', [3, 6, 4, 2]), 'Abm9\n....\n...*2\n*...\n..*.\n....\n.*..');
  equal(layoutDiagram([4, 6, 4, 1]).firstFret, 1);
  equal(layoutDiagram([10, 10, 6, 10]).firstFret, 6);
});

test('SVG diagrams draw dots, open rings and muted crosses with tone classes', () => {
  const svg = renderSvg([-1, 0, 2, 3], [undefined, 1, 0, 2]);

  equal(svg.includes('class="mute"'), true);
  equal(svg.includes('class="open note1"'), true);
  equal(svg.includes('class="down note0"'), true);
  equal(svg.includes('class="down note2"'), true);
  equal(svg.includes('class="zero"'), true);
  equal(svg.includes('fret-number'), false);
});

test('SVG diagrams of shifted shapes show the fret number and no zero row', () => {
  const svg = renderSvg([3, 0, 6, 5]);

  equal(svg.includes('<text class="fret-number" x="4.2" y="1.5">3</text>'), true);
  equal(svg.includes('class="zero"'), false);
  equal(svg.includes('class="open"'), true);
  equal(svg.includes('cx="0.5" cy="1.5"'), true);
});

test('SVG diagrams use the same viewBox for unshifted and shifted shapes', () => {
  const unshifted = renderSvg([0, 4, 3, 2]);
  const shifted = renderSvg([3, 0, 6, 5]);
  const twoDigit = renderSvg([0, 0, 10, 0]);

  for (const svg of [unshifted, shifted, twoDigit]) {
    equal(svg.includes('viewBox="0 0 5.5 6"'), true);
  }
});

test('SVG diagrams provide room for two-digit starting frets', () => {
  const svg = renderSvg([0, 0, 10, 0]);

  equal(svg.includes('viewBox="0 0 5.5 6"'), true);
  equal(svg.includes('x="4.2" y="1.5">10</text>'), true);
  equal(renderAscii('X', [0, 0, 10, 0]), 'X\noo.o\n..*.10\n....\n....\n....\n....');
});

test('fret 12 is displayed as 0 without changing its position', () => {
  const shape = [12, 16, -1, 0];
  const { firstFret, rows } = layoutDiagram(shape);
  const svg = renderSvg(shape);

  equal(firstFret, 12);
  deepStrictEqual(rows[0], ['empty', 'empty', 'mute', 'open']);
  deepStrictEqual(rows[1], ['dot', 'empty', 'empty', 'empty']);
  equal(renderAscii('X', shape), 'X\n..xo\n*...0\n....\n....\n....\n.*..');
  equal(svg.includes('class="fret-number" x="4.2" y="1.5">0</text>'), true);
  equal(svg.includes('class="zero"'), false);
  equal(svg.includes('viewBox="0 0 5.5 6"'), true);
});

test('the first row holds open and muted strings instead of fretted notes', () => {
  const { firstFret, rows } = layoutDiagram([3, 0, 6, 5]);

  equal(firstFret, 3);
  deepStrictEqual(rows[0], ['empty', 'open', 'empty', 'empty']);
  deepStrictEqual(rows[1], ['dot', 'empty', 'empty', 'empty']);
});
