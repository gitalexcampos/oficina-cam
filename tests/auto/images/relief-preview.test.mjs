import assert from 'node:assert/strict';
import {createReliefPreview, renderReliefMap} from '../../../src/images/relief-preview.js';

const dimensions = {widthMM: 12, heightMM: 7, reliefMM: 3, baseMM: 1.5};
const source = {
  width: 3, height: 2,
  reference: new Uint8ClampedArray([11, 23, 54, 255, 0, 0, 0, 0, 50, 10, 25, 127,
    207, 90, 22, 255, 120, 22, 10, 255, 18, 100, 200, 255]),
  heights: new Float32Array([0, .5, 1, .5, .75, 1])
};
const canvas = {
  getContext(kind) {
    assert.equal(kind, '2d');
    return {
      createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
      putImageData: image => { this.pixels = image.data; }
    };
  }
};
const paint = (...params) => {
  renderReliefMap(canvas, source, dimensions, ...params);
  return canvas.pixels;
};
const original = structuredClone(source);
assert.deepEqual(paint('reference'), source.reference);
assert.deepEqual([canvas.width, canvas.height], [3, 2]);
const grayscale = paint('height');
assert.deepEqual([...grayscale.slice(0, 12)], [0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255]);
const composite = paint('height', 1);
assert.deepEqual([...composite.slice(0, 8)], [11, 23, 54, 255, 128, 128, 128, 255]);
assert.equal(composite[8], Math.round(255 + (50 - 255) * 127 / 255));
const fromRight = paint('shade', 0, 0);
const fromLeft = paint('shade', 0, Math.PI);
assert.ok(fromLeft[0] > fromRight[0], 'The slope faces the light from the left');
assert.deepEqual(paint('height', 0, Math.PI), grayscale, 'Lighting must not affect elevations');
assert.deepEqual(source, original);
source.heights[1] = 0;
assert.notDeepEqual(paint('shade', 0, Math.PI), fromLeft, 'In-place paint updates are visible');
assert.equal(paint('height', 0, 0, true)[4], 0);

const afterStroke = structuredClone(source);
const woods = ['walnut','oak','pine','ipe','peroba','mdf','plywood'];
const fallbackColors = new Set();
for (const material of woods) {
  const preview = paint('shade', 0, 0, false, material);
  fallbackColors.add(preview.join(','));
  assert.deepEqual(paint('height', 0, 0, false, material), paint('height'));
  assert.deepEqual(paint('reference', 0, 0, false, material), source.reference);
}
assert.equal(fallbackColors.size, woods.length, 'Each board has its own fallback appearance');
assert.deepEqual(paint('shade', 0, 0, false, 'default'), paint('shade'));
assert.deepEqual(source, afterStroke, 'Wood is independent of the editable height field');

for (const getContext of [() => null, () => { throw Error('GPU disabled'); }]) {
  const noGPU = {ownerDocument: {createElement: () => ({getContext})}};
  assert.equal(createReliefPreview(noGPU), null, 'A blocked GPU supports the 2D fallback');
}
console.log('Relief preview passed: light, heights, overlay, repaint, seven boards and missing WebGL.');
