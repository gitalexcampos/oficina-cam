// Compare the Rust fixture checksums with fresh XYZ maps from the frozen JS renderer.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const base = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const root = fileURLToPath(new URL('../../', import.meta.url));
const module = execFileSync('git', ['show', base + ':src/simulation/stock-materials.js'], {cwd: root});
const {createStockMaps} = await import('data:text/javascript;base64,' + module.toString('base64'));

const fixtures = [
 ['offset-region', {
  x0: -12.5, y0: 7.25, nx: 3, ny: 2, dx: 0.25, dy: 0.625, bottom: -14.5, maxInitialHeight: 0,
  heights: [-14.5, -14.5000005, -14.25, -9.5, -5.25, -4],
 }],
 ['expanded-span', {
  x0: 0, y0: 0, nx: 4, ny: 1, dx: 0.5, dy: 0.75, bottom: -1, maxInitialHeight: 0,
  heights: [-1, -0.5, 0, 1],
 }],
 ['minimum-span', {
  x0: 0.125, y0: -0.25, nx: 2, ny: 2, dx: 0.25, dy: 0.25, bottom: 0, maxInitialHeight: 0,
  heights: [-0.0000005, 0.0005, 0.005, 0.0075],
 }],
 ['whole-detail-grid', {
  x0: 0, y0: 0, nx: 288, ny: 288, dx: 0.25, dy: 0.25, bottom: -14.53, maxInitialHeight: 0,
  // Synthetic patch inside a grid of the same size as the paused assembly.
  heights: Array.from({length: 288 * 288}, (_, k) => {
   const x = k % 288, y = Math.floor(k / 288);
   return x >= 240 && y < 64 ? -14.53 + (x * 17 + y * 29) % 128 / 16 : 0;
  }),
 }],
];

function capture(stock) {
 const textures = new Map(), uniforms = new Map();
 let unit;
 const gl = {
  TEXTURE0: 0, TEXTURE1: 1, TEXTURE_2D: 2, RGBA: 3, UNSIGNED_BYTE: 4,
  TEXTURE_MIN_FILTER: 5, TEXTURE_MAG_FILTER: 6, TEXTURE_WRAP_S: 7, TEXTURE_WRAP_T: 8,
  LINEAR: 9, REPEAT: 10, CLAMP_TO_EDGE: 11,
  activeTexture(next) { unit = next; },
  createTexture() { return {}; },
  bindTexture() {},
  texParameteri() {},
  texImage2D(target, level, internalFormat, width, height, border, format, type, bytes) {
   assert.equal(target, this.TEXTURE_2D);
   assert.equal(level, 0);
   assert.equal(border, 0);
   assert.equal(internalFormat, this.RGBA);
   assert.equal(format, this.RGBA);
   assert.equal(type, this.UNSIGNED_BYTE);
   assert.equal(bytes.length, 4 * width * height);
   assert.ok(!textures.has(unit), 'Expected one full upload per map');
   textures.set(unit, {width, height, bytes: Uint8Array.from(bytes)});
  },
  uniform1i() {},
  uniform4f(key, ...values) { uniforms.set(key, values.map(Math.fround)); },
 };
 createStockMaps(gl, stock).bind(
  {Grain: 'grain', Surface: 'surface', Board: 'board', Grid: 'grid'},
  stock.heights.reduce((max, height) => Math.max(max, height), stock.bottom),
 );
 const grain = textures.get(gl.TEXTURE0), surface = textures.get(gl.TEXTURE1);
 assert.deepEqual([grain.width, grain.height], [256, 256]);
 assert.deepEqual([surface.width, surface.height], [stock.nx, stock.ny]);
 const parameters = Buffer.alloc(40);
 parameters.writeUInt32LE(surface.width, 0);
 parameters.writeUInt32LE(surface.height, 4);
 for (const [index, value] of [...uniforms.get('board'), ...uniforms.get('grid')].entries()) {
  parameters.writeFloatLE(value, 8 + index * 4);
 }
 return {grain: grain.bytes, surface: surface.bytes, parameters};
}

function checksum(...parts) {
 let state = 0xcbf29ce484222325n;
 for (const bytes of parts) {
  for (const byte of bytes) {
   state = BigInt.asUintN(64, (state ^ BigInt(byte)) * 0x100000001b3n);
  }
 }
 return '0x' + state.toString(16).padStart(16, '0');
}

const observed = new Map();
let grainChecksum;
for (const [name, stock] of fixtures) {
 const {grain, surface, parameters} = capture(stock);
 const hash = checksum(grain);
 grainChecksum ??= hash;
 assert.equal(hash, grainChecksum, 'Grain changed with stock geometry');
 observed.set(name, checksum(surface, parameters));
}
const rust = readFileSync(new URL('../../native/ui/src/render/stock_gpu/maps.rs', import.meta.url), 'utf8');
assert.equal(rust.match(/const EXPECTED_GRAIN: u64 = (0x[0-9a-f]{16});/u)?.[1], grainChecksum);
const expected = new Map(
 Array.from(rust.matchAll(/\("([^"]+)", (0x[0-9a-f]{16})\),/gu), ([, name, hash]) => [name, hash]),
);
assert.deepEqual(expected, observed, 'Rust fixtures differ from the frozen JS maps');
console.log('PASS: Recorded checksums for 256 × 256 RGBA grain and ' + observed.size + ' stock map fixtures match ' + base + '.');
