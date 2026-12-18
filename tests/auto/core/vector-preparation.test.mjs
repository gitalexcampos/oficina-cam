import assert from 'node:assert/strict';
import {meanRasterBand, preparePhotoInk, prepareDrawingInk, suggestContour} from '../../../src/images/vector-preparation.js';
import {rasterInkMask, outlineInkMask} from '../../../src/images/raster-vector.js';

function image(width, height, shade) {
 const tones = Uint8Array.from({length: width * height}, (_, i) => shade(i % width, Math.floor(i / width)));
 return {width, height, tones, alpha: new Uint8Array(tones.length).fill(255)};
}

const count = mask => mask.field.reduce((n, v) => n + Number(v >= mask.level), 0);

// Compare to a direct two-dimensional average at both corners and interior.
// Asymmetric sizes guard against transposed or shifted output.
const band = image(7, 4, (x, y) => x * 6 + y ** 3);
for (const radius of [1, 1.6, 8]) {
 const result = meanRasterBand(band.tones, 7, 4, radius);
 for (let i = 0; i < result.length; i++) {
  let sum = 0, size = 0;
  band.tones.forEach((v, j) => {
   if (Math.max(Math.abs(i % 7 - j % 7), Math.abs(Math.floor(i / 7) - Math.floor(j / 7))) <= Math.round(radius)) {
    size++;
    sum += v;
   }
  });
  assert.ok(Math.abs(result[i] - sum / size) < 1e-5);
 }
}
const twice = meanRasterBand(band.tones, 7, 4, 2, 2);
assert.deepEqual(twice, meanRasterBand(meanRasterBand(band.tones, 7, 4, 2), 7, 4, 2));

const logo = image(80, 50, (x, y) => x < 20 || y < 20 ? 0 : 255);
const manual = {threshold: 109, invert: false, minArea: 0};
assert.deepEqual(prepareDrawingInk(logo, 20, 15, manual).mask, rasterInkMask(logo, 20, 15, manual));
assert.equal(suggestContour(logo), 'original');
logo.tones[4] = 109;
assert.equal(suggestContour(logo), 'faithful');
logo.alpha[4] = 0;
assert.equal(suggestContour(logo), 'original');
logo.alpha[5] = 160;
assert.equal(suggestContour(logo), 'faithful');

const dual = image(20, 4, x => x < 6 ? 180 : 250);
const auto = {preparation: 'auto', threshold: 19};
assert.equal(prepareDrawingInk(dual, 20, 4, auto).threshold, 40);
assert.equal(prepareDrawingInk(dual, 20, 4, {...auto, invert: true}).threshold, 215);
dual.alpha.fill(128);
assert.equal(prepareDrawingInk(dual, 20, 4, auto).threshold, 21);
assert.equal(auto.threshold, 19);
const blank = image(48, 32, () => 210);
assert.equal(prepareDrawingInk(blank, 12, 8, auto).threshold, 128);
const flat = prepareDrawingInk(blank, 12, 8, {preparation: 'paper'});
assert.equal(flat.lowContrast, true);
assert.equal(flat.prepared, blank);

// A wide ink patch with a rectangular opening under uneven illumination.
// The right-hand ink is lighter than paper at the left edge.
const motif = (x, y) => x >= 21 && x <= 147 && y > 20 && y < 100 && !(x > 60 && x < 90 && y > 47 && y < 70);
const shadow = image(180, 120, (x, y) => Math.round((motif(x, y) ? 56 : 144) + x * .55));
const expected = 127 * 79 - 29 * 22;
const paper = prepareDrawingInk(shadow, 90, 60, {preparation: 'paper'});
assert.equal(paper.lowContrast, false);
assert.equal(count(paper.mask), expected);
assert.notEqual(count(prepareDrawingInk(shadow, 90, 60).mask), expected);
paper.mask.field.forEach((v, i) => assert.equal(v >= paper.mask.level, motif(i % 180, Math.floor(i / 180))));
assert.equal(outlineInkMask(paper.mask).vectorPaths.length, 2);

// Synthetic continuous tones, local texture and isolated noise at several scales.
const photo = image(192, 144, (x, y) => Math.round(114 + 47 * Math.sin(x * .173) +
 42 * Math.cos(y * .365) + 36 * Math.sin((x * y) * .27)));
const before = structuredClone(photo);
const mixed = options => preparePhotoInk(photo, 160, 120, options);
const base = mixed({cleanup: 0}), cleaned = mixed(), fine = mixed({method: 'fine', cleanup: 0});
assert.deepEqual([base.cut, base.spots, base.holes, count(base.mask)], [6.5, 0, 0, 12349]);
assert.deepEqual([cleaned.spots, cleaned.holes, count(cleaned.mask), cleaned.mask.removed], [18, 27, 12363, 0]);
assert.deepEqual([fine.cut, count(fine.mask)], [6, 9601]);
assert.deepEqual(base.prepared, cleaned.prepared);
assert.ok(mixed({minArea: 3}).mask.removed > 0);
const layers = [-42, 13, 72].map(cut => mixed({method: 'layers', cut, cleanup: 0}).mask);
assert.deepEqual(layers.map(count), [21088, 11391, 2797]);
for (let i = 0; i < photo.tones.length; i++) {
 assert.ok(layers[0].field[i] >= layers[1].field[i] && layers[1].field[i] >= layers[2].field[i]);
}
const focus = mixed({focus: [.25, .25, .5, .5], cleanup: 0});
assert.notDeepEqual(focus.prepared.tones, base.prepared.tones);
for (let y = 52; y < 92; y++) {
 const start = y * photo.width + 76;
 assert.deepEqual(focus.prepared.tones.slice(start, start + 40), base.prepared.tones.slice(start, start + 40));
}
assert.deepEqual(photo, before);

// An opaque white speck in a broad dark area may close in a photo.
// A transparent punch at the same location must never close.
const stamp = image(384, 100, (x, y) => x >= 10 && x < 374 && y >= 10 && y < 90 ? 0 : 255);
const gap = 50 * stamp.width + 80;
stamp.tones[gap] = 255;
const fixed = preparePhotoInk(stamp, 120, 30);
assert.equal(fixed.holes, 1);
assert.equal(fixed.mask.field[gap], 255);
assert.equal(prepareDrawingInk(stamp, 120, 30).mask.field[gap], 0);
stamp.alpha[gap] = 0;
stamp.alpha[gap + 11] = 155;
for (const invert of [false, true]) {
 for (const prepare of [preparePhotoInk, prepareDrawingInk]) {
  const opts = {invert, preparation: 'paper'};
  stamp.tones[gap] = 255;
  const white = prepare(stamp, 120, 30, opts);
  stamp.tones[gap] = 0;
  const black = prepare(stamp, 120, 30, opts);
  assert.deepEqual(white.mask.field, black.mask.field);
  assert.equal(white.mask.field[gap], 0);
  assert.ok(white.mask.field[gap + 11] <= 155);
 }
}
assert.throws(() => preparePhotoInk(blank, 4, 2), /variação/);
assert.throws(() => preparePhotoInk({...blank, alpha: new Uint8Array(1)}, 4, 2), /Pixels/);
assert.throws(() => preparePhotoInk({...photo, width: 0}, 1, 1), /Pixels/);
assert.throws(() => mixed({focus: [.9, .4, .4, .2]}), /foco/);
assert.throws(() => mixed({focus: [0, 0, .4, 0]}), /foco/);
assert.throws(() => mixed({method: 'unavailable'}), /perfil/);
assert.throws(() => mixed({cut: NaN}), /corte/);
assert.throws(() => mixed({cleanup: -1}), /limpeza/);
assert.throws(() => prepareDrawingInk(shadow, 10, 10, {preparation: 'invalid'}), /preparação/);
console.log('PASS vector preparation: drawing, adaptive paper, auto threshold, photo profiles, focus, cleanup and transparency.');
