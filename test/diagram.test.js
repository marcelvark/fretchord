import { deepStrictEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { layoutDiagram, renderAscii, renderSvg } from '../diagram.js';

test('unshifted diagrams show open and muted strings on the first row', () => {
  equal(renderAscii('Em', [0, 4, 3, 2]), 'Em\no---\n....\n...*\n..*.\n.*..\n....');
  equal(renderAscii('X', [-1, 0, 1, 2]), 'X\nxo--\n..*.\n...*\n....\n....\n....');
});

test('shifted diagrams label the first row with its fret', () => {
  equal(renderAscii('Cm9', [5, 3, 6, 5]), 'Cm9\n.*..3\n....\n*..*\n..*.\n....\n....');
  equal(renderAscii('Cm9', [7, 0, 6, 6]), 'Cm9\n.o..3\n....\n....\n..**\n*...\n....');
});

test('without a preferred start fret the diagram starts at the lowest fretted note', () => {
  equal(renderAscii('Abm9', [3, 6, 4, 2]), 'Abm9\n...*2\n*...\n..*.\n....\n.*..\n....');
  equal(layoutDiagram([4, 6, 4, 1]).firstFret, 1);
  equal(layoutDiagram([11, 11, 6, 11]).firstFret, 6);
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

  equal(svg.includes('fret-number'), true);
  equal(svg.includes('class="zero"'), false);
  equal(svg.includes('class="open"'), true);
});

test('SVG diagrams reserve space for one fret digit whether or not it is shown', () => {
  const unshifted = renderSvg([0, 4, 3, 2]);
  const shifted = renderSvg([3, 0, 6, 5]);

  equal(unshifted.includes('viewBox="0 0 4.7 6"'), true);
  equal(shifted.includes('viewBox="0 0 4.7 6"'), true);
});

test('fret 12 is displayed as 0 without changing its position', () => {
  const shape = [12, 17, -1, 0];
  const { firstFret, rows } = layoutDiagram(shape);
  const svg = renderSvg(shape);

  equal(firstFret, 12);
  deepStrictEqual(rows[0], ['dot', 'empty', 'mute', 'open']);
  equal(renderAscii('X', shape), 'X\n*.xo0\n....\n....\n....\n....\n.*..');
  equal(svg.includes('class="fret-number" x="4.2" y="0.5">0</text>'), true);
  equal(svg.includes('class="zero"'), false);
  equal(svg.includes('viewBox="0 0 4.7 6"'), true);
});

test('the first row can hold both a dot and an open string', () => {
  const { firstFret, rows } = layoutDiagram([3, 0, 6, 5]);

  equal(firstFret, 3);
  deepStrictEqual(rows[0], ['dot', 'open', 'empty', 'empty']);
});
