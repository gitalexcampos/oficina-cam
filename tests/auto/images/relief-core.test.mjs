import assert from 'node:assert/strict';
import {inflateSync, crc32} from 'node:zlib';
import {parseSTL} from '../../../src/cam/engine.js';
import {balance, sample, beginStroke, applyBrush, camGrid, binarySTL, grayPNG16} from '../../../src/images/relief-core.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
const width = 47, height = 19, center = 9 * width + 23;
const plain = new Float32Array(width * height).fill(.4);
const opaque = new Uint8Array(4 * plain.length).fill(255);
const uniform = balance(plain, opaque, width, height);
assert.deepEqual(uniform, plain);
assert.notEqual(plain, uniform);
opaque[4 * center + 3] = 0;
assert.equal(balance(plain, opaque, width, height)[center], 0);
opaque[4 * center + 3] = 255;
const peak = plain.slice();
peak[center] = .8;
const pigmented = opaque.slice();
for (let i = 0; i < pigmented.length; i += 4) pigmented[i] = 0;
const first = balance(peak, opaque, width, height);
const second = balance(peak, pigmented, width, height);
assert.ok(second[center] < first[center] && second[center] > .4);
assert.ok(first[center] < peak[center]);
close(sample(peak, width, height, 22.5, 8.5), .5);

for (const mode of ['raise', 'lower', 'smooth', 'invert']) {
 const map = peak.slice(), start = beginStroke(map);
 const settings = {mode, radiusX: 8, radiusY: 2, delta: .18, strength: .7};
 assert.equal(applyBrush(map, width, height, start, 23, 9, settings), true);
 const result = map.slice();
 assert.equal(applyBrush(map, width, height, start, 23, 9, settings), false);
 assert.deepEqual(map, result);
 assert.deepEqual(start.original, peak);
 if (mode === 'raise' || mode === 'lower') {
  close(map[center], peak[center] + (mode === 'raise' ? .126 : -.126));
  close(map[center - 4], map[center + width]);
  assert.notEqual(map[center - 4], plain[center - 4]);
 }
 if (mode === 'smooth') close(map[center], .8 - .7 * (.4 - .4 / 21));
 if (mode === 'invert') close(map[center], .24);
 assert.equal(map[center + 2 * width], peak[center + 2 * width]);
}
const border = plain.slice();
border[0] = .6;
applyBrush(border, width, height, beginStroke(border), 0, 0, {mode: 'invert', detail: true, radiusX: 3});
close(border[0], .3);
const limited = plain.slice();
applyBrush(limited, width, height, beginStroke(limited), 11, 5, {mode: 'lower', radiusX: 4, delta: 1});
assert.equal(limited[5 * width + 11], 0);

// Compare the compressor and checksums to Node's independent PNG primitives.
const map16 = Float32Array.from({length: 223 * 191}, (_, i) => (i * 241 % 65536) / 65535);
const image = Buffer.from(grayPNG16(map16, 223, 191));
assert.equal(image[24], 16);
assert.equal(image[25], 0);
const chunks = [];
for (let p = 8; p < image.length;) {
 const end = p + 8 + image.readUInt32BE(p);
 assert.equal(image.readUInt32BE(end), crc32(image.subarray(p + 4, end)));
 if (image.toString('ascii', p + 4, p + 8) === 'IDAT') chunks.push(image.subarray(p + 8, end));
 p = end + 4;
}
const pixels = inflateSync(Buffer.concat(chunks));
for (let i = 0; i < map16.length; i++)
 assert.equal(pixels.readUInt16BE(2 * i + Math.floor(i / 223) + 1), i * 241 % 65536);

// A raised top-left corner stays at positive Y after STL import. Each directed
// edge must be paired with one edge in the opposite direction, including the base.
const grid = new Float32Array(9 * 5);
grid[0] = 1;
grid[44] = .5;
const file = binarySTL(grid, 9, 5, 27.5, 2.25, .5, 12);
const model = parseSTL(file);
assert.deepEqual(model.size, [27.5, 12, 2.75]);
assert.ok(model.triangles.some(t => t[0] === 0 && t[1] === 12 && t[2] === 0));
const edges = new Set();
for (const triangle of model.triangles) {
 const corners = [0, 3, 6].map(n => triangle.slice(n, n + 3).join(','));
 for (let j = 0; j < 3; j++) {
  const side = corners[j] + '|' + corners[(j + 1) % 3];
  assert.ok(!edges.has(side));
  edges.add(side);
 }
}
for (const edge of edges) assert.ok(edges.has(edge.split('|').reverse().join('|')));

const tilted = Float32Array.from({length: 960 * 672}, (_, i) => (i % 960) / 959);
const cut = camGrid(tilted, 960, 672);
assert.equal(cut.width, 420);
assert.equal(cut.height, 294);
// A mirrored ramp has complementary area means. An isolated bright pixel
// straddling two output bins must contribute proportionally to both.
close(cut.values[110] + cut.values[309], 1);
assert.equal(cut.values[110], cut.values[cut.width + 110]);
const pulse = Float32Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0, 0);
const averaged = camGrid(pulse, 5, 2, 22);
assert.equal(averaged.width, 3);
close(averaged.values[0], 1 / 3);
close(averaged.values[1], 1 / 4);
close(averaged.values[2], 0);
const reduced = binarySTL(cut.values, cut.width, cut.height, 100.5, 7, 1, 70.35);
assert.equal(new DataView(reduced).getUint32(80, true), 249806);
assert.equal(camGrid(plain, width, height).values, plain);
const minimum = camGrid(grid, 9, 5, 250000, 784);
assert.deepEqual([minimum.width, minimum.height], [2, 2]);
assert.throws(() => camGrid(grid, 9, 5, 250000, 783), /malha/);
assert.throws(() => binarySTL(grid, 9, 5, Infinity, 2, 1), /dimensões/);
assert.throws(() => binarySTL(grid, 9, 5, 10, 2, 0), /dimensões/);
assert.throws(() => grayPNG16([0, NaN], 2, 1), /grade/);
assert.throws(() => balance(plain, opaque, width - 1, height), /grade/);
console.log('PASS: multiscale photo relief, four brushes, edge-aware corrections, 16-bit output, closed STL and CAM reduction.');
