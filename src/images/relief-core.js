import {nativeImageBalance,nativeImageBlur,nativeImageResample,nativeImageSTL} from './image-kernel.js';
import {STL_EXPORT_MAX_TRIANGLES} from '../importers/stl-export.js';

const gridError = 'A grade do relevo é inválida.';
const clamp01 = value => Math.max(0, Math.min(value, 1));

function checkMap(data, width, height, minimum = 2) {
 for (const size of [width, height]) {
  if (!Number.isInteger(size) || size < minimum || size > 1025) throw Error(gridError);
 }
 if (data?.length !== width * height) throw Error(gridError);
 for (let i = 0; i < data.length; i++) {
  if (!Number.isFinite(data[i])) throw Error(gridError);
 }
}

// The application and the PNG reader share the same pixel-center convention.
export function sample(data, width, height, x, y) {
 x = Math.min(width - 1, Math.max(x, 0));
 y = Math.min(height - 1, Math.max(y, 0));
 const x0 = Math.trunc(x), y0 = Math.trunc(y);
 const top = y0 * width + x0;
 const bottom = top + (y0 + 1 < height ? width : 0);
 const dx = x - x0;
 const step = x0 + 1 < width ? 1 : 0;
 const first = data[top] + dx * (data[top + step] - data[top]);
 const last = data[bottom] + dx * (data[bottom + step] - data[bottom]);
 return first + (y - y0) * (last - first);
}

// Each pass writes a transposed raster. Two passes restore the original axes.
// Prefix sums allow smoothing large brushes without walking the entire disc for every pixel.
function averageRows(data, columns, rows, radius, repeatEdges) {
 const sums = new Float64Array(columns + 1);
 const output = new Float32Array(data.length);
 for (let y = 0; y < rows; y++) {
  const offset = y * columns;
  for (let x = 0; x < columns; x++) sums[x + 1] = sums[x] + data[offset + x];
  for (let x = 0; x < columns; x++) {
   const left = Math.max(x - radius, 0);
   const right = Math.min(x + radius + 1, columns);
   let sum = sums[right] - sums[left];
   if (repeatEdges) {
    sum += (left - x + radius) * data[offset];
    sum += (x + radius + 1 - right) * data[offset + columns - 1];
   }
   output[x * rows + y] = sum / (repeatEdges ? 2 * radius + 1 : right - left);
  }
 }
 return output;
}

function soften(data, width, height, rx, ry, repeatEdges) {
 const columns = averageRows(data, width, height, rx, repeatEdges);
 return averageRows(columns, height, width, ry, repeatEdges);
}

// Separate broad shape from short wavelength detail. Vivid, smooth color changes
// are more likely to be pigment than relief. Coherent texture restores detail.
export function balance(tones, rgba, width, height) {
 checkMap(tones, width, height, 1);
 if (rgba?.length !== tones.length * 4) throw Error(gridError);
 const native = nativeImageBalance(tones, rgba, width, height);
 if (native) return native;
 const smoothing = (data, fraction) => {
  const radius = Math.max(1, Math.round(Math.max(width, height) * fraction));
  return soften(data, width, height, radius, radius, true);
 };
 const filtered = smoothing(tones, .001);
 const local = smoothing(smoothing(filtered, .003), .003);
 const shape = smoothing(smoothing(local, .012), .012);
 const variation = new Float32Array(tones.length);
 const saturation = new Float32Array(tones.length);
 for (let i = 0; i < tones.length; i++) {
  const offset = i * 4;
  const red = rgba[offset], green = rgba[offset + 1], blue = rgba[offset + 2];
  saturation[i] = (Math.max(red, green, blue) - Math.min(red, green, blue)) / 255;
  variation[i] = Math.min(.2, Math.abs(filtered[i] - local[i]));
 }
 const structure = smoothing(variation, .006);
 const color = smoothing(saturation, .008);
 const heights = new Float32Array(tones.length);
 for (let i = 0; i < heights.length; i++) {
  if (!rgba[i * 4 + 3]) continue;
  const pigment = clamp01((color[i] - .12) / .42);
  const texture = clamp01(structure[i] / .04);
  const detail = (.35 + .65 * texture) * (1 - .90 * pigment);
  const body = local[i] + (shape[i] - local[i]) * (.08 + pigment * .42);
  const accent = (.28 + .64 * detail) * (filtered[i] - local[i]) + .50 * detail * (tones[i] - filtered[i]);
  heights[i] = clamp01(body + .2 * Math.tanh(accent * 5));
 }
 return heights;
}

export function beginStroke(heights) {
 return {original: Float32Array.from(heights), influence: new Float32Array(heights.length)};
}

function brushRegion(width, height, cx, cy, rx, ry, paint) {
 const rowStart = Math.max(Math.ceil(cy - ry), 0);
 const rowEnd = Math.min(Math.floor(cy + ry), height - 1);
 for (let y = rowStart; y <= rowEnd; y++) {
  const dy = (y - cy) / ry;
  const halfSpan = rx * Math.sqrt(Math.max(0, 1 - dy * dy));
  const start = Math.max(Math.ceil(cx - halfSpan), 0);
  const end = Math.min(Math.floor(cx + halfSpan), width - 1);
  for (let x = start; x <= end; x++) {
   const dx = (x - cx) / rx;
   paint(y * width + x, Math.sqrt(dx * dx + dy * dy));
  }
 }
}

export function applyBrush(heights, width, height, stroke, x, y, options) {
 const {mode, radiusX, radiusY = radiusX, strength = 1, delta = .1, detail = false} = options;
 if (!['raise', 'lower', 'invert', 'smooth'].includes(mode)) throw Error('Pincel desconhecido.');
 if (![x, y, radiusX, radiusY, strength, delta].every(Number.isFinite) || Math.min(radiusX, radiusY, strength) <= 0) return false;
 const {original, influence} = stroke;
 if (width * height !== heights.length || original.length !== heights.length || influence.length !== heights.length) throw Error(gridError);
 const visit = paint => brushRegion(width, height, x, y, radiusX, radiusY, paint);
 const needsMean = mode === 'smooth' || (mode === 'invert' && detail);
 if (needsMean && !stroke.local) {
  const radius = size => Math.max(1, Math.round(size / 3));
  const rx = radius(radiusX), ry = radius(radiusY);
  stroke.local = nativeImageBlur(original, width, height, rx, ry) ?? soften(original, width, height, rx, ry, false);
 }
 if (mode === 'invert' && !detail && stroke.pivot === undefined) {
  let sum = 0, count = 0;
  visit((index, distance) => {
   if (distance < .6 || distance > .9) return;
   sum += original[index];
   count++;
  });
  const level = count ? sum / count : sample(original, width, height, x, y);
  stroke.pivot = Number.isFinite(options.pivot) ? clamp01(options.pivot) : level;
 }
 const change = mode === 'raise' ? clamp01(delta) : -clamp01(delta);
 const pressure = clamp01(strength);
 let modified = false;
 visit((index, distance) => {
  // Every stamp refers to the state at pointer-down. Revisiting a pixel within
  // one gesture does not add extra material or reverse an inversion.
  const amount = Math.fround(pressure * (1 - distance) ** 2 * (1 + 2 * distance));
  if (amount <= influence[index]) return;
  influence[index] = amount;
  const start = original[index];
  let adjustment = change;
  if (mode === 'smooth') adjustment = stroke.local[index] - start;
  if (mode === 'invert') adjustment = 2 * ((detail ? stroke.local[index] : stroke.pivot) - start);
  const result = Math.fround(clamp01(start + adjustment * amount));
  if (result === heights[index]) return;
  heights[index] = result;
  modified = true;
 });
 return modified;
}

// Exact number of triangles for a grid with a skirt and a triangle fan on the bottom.
function triangleCount(width, height) {
 return 2 * (width + 2) * (height + 2) - 18;
}

// Average a fractional interval of a scanline using its piecewise-linear integral.
function resampleRows(data, width, height, columns) {
 const output = new Float32Array(columns * height);
 const area = new Float64Array(width + 1);
 const step = (width - 1) / (columns - 1);
 for (let row = 0; row < height; row++) {
  const start = row * width;
  for (let x = 0; x < width; x++) area[x + 1] = area[x] + data[start + x];
  let previous = 0, left = 0;
  for (let x = 0; x < columns; x++) {
   const right = x === columns - 1 ? width : (x + .5) * step + .5;
   const pixel = Math.floor(right);
   let integral = area[pixel];
   if (pixel < width) integral += (right - pixel) * data[start + pixel];
   output[x * height + row] = (integral - previous) / (right - left);
   previous = integral;
   left = right;
  }
 }
 return output;
}

export function camGrid(values, width, height, maxTriangles = STL_EXPORT_MAX_TRIANGLES, maxBytes = 25000000) {
 checkMap(values, width, height);
 const bySize = Math.floor((maxBytes - 84) / 50);
 const limit = Math.min(STL_EXPORT_MAX_TRIANGLES, bySize, Math.floor(maxTriangles));
 if (!(limit >= triangleCount(2, 2))) throw Error('Limite de malha inválido.');
 let columns = width, rows = height;
 // Step down at the next rounding boundary on either axis, preserving aspect.
 while (triangleCount(columns, rows) > limit) {
  const nextX = columns > 2 ? (columns - .5) / width : 0;
  const nextY = rows > 2 ? (rows - .5) / height : 0;
  if (nextX >= nextY) columns--;
  if (nextY >= nextX) rows--;
 }
 if (columns === width && rows === height) return {values, width, height};
 const native = nativeImageResample(values, width, height, columns, rows);
 if (native) return {values:native, width:columns, height:rows};
 const first = resampleRows(values, width, height, columns);
 return {values: resampleRows(first, height, columns, rows), width: columns, height: rows};
}

// Stream triangles from two adjacent scanlines. A full-resolution export can
// be much larger than a CAM import, so avoid building an array of all faces.
export function binarySTL(heights, width, height, widthMM, reliefMM, baseMM, heightMM = widthMM * height / width) {
 checkMap(heights, width, height);
 const valid = mm => Number.isFinite(mm) && mm >= .001 && mm <= 2000;
 if (![widthMM, heightMM, baseMM, reliefMM, baseMM + reliefMM].every(valid))
  throw Error('Informe dimensões de 0,001 a 2000 mm. A base mais o relevo deve caber em 2000 mm.');
 const count = triangleCount(width, height);
 const file = new Uint8Array(84 + count * 50);
 file.set(new TextEncoder().encode('Oficina CAM | Photo relief | mm'));
 const stl = new DataView(file.buffer);
 stl.setUint32(80, count, true);
 if (nativeImageSTL(heights, width, height, widthMM, heightMM, reliefMM, baseMM, file, gridError)) return file.buffer;
 let position = 84;

 function writePoint(x, y, z) {
  stl.setFloat32(position, x, true);
  stl.setFloat32(position + 4, y, true);
  stl.setFloat32(position + 8, z, true);
  position += 12;
 }
 function face(a, b, c) {
  const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2];
  const x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
  const nx = y1 * z2 - y2 * z1;
  const ny = z1 * x2 - z2 * x1;
  const nz = x1 * y2 - x2 * y1;
  const norm = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (!(norm > 0)) throw Error(gridError);
  writePoint(nx / norm, ny / norm, nz / norm);
  writePoint(a[0], a[1], a[2]);
  writePoint(b[0], b[1], b[2]);
  writePoint(c[0], c[1], c[2]);
  position += 2;
 }
 const middle = [widthMM / 2, heightMM / 2, 0];
 function wall(a, b) {
  const lowA = [a[0], a[1], 0], lowB = [b[0], b[1], 0];
  face(lowA, lowB, b);
  face(b, a, lowA);
  face(lowA, middle, lowB);
 }
 const last = width - 1;
 const line = row => {
  const y = Math.fround(heightMM * (1 - row / (height - 1)));
  return Array.from({length: width}, (_, col) => {
   const x = Math.fround(widthMM * col / last);
   const z = Math.fround(baseMM + reliefMM * clamp01(heights[row * width + col]));
   return [x, y, z];
  });
 };
 let above = line(0);
 for (let x = 1; x < width; x++) wall(above[x], above[x - 1]);
 for (let y = 1; y < height; y++) {
  const below = line(y);
  wall(above[0], below[0]);
  wall(below[last], above[last]);
  for (let x = 1; x < width; x++) {
   face(above[x - 1], below[x - 1], below[x]);
   face(above[x - 1], below[x], above[x]);
  }
  above = below;
 }
 for (let x = 1; x < width; x++) wall(above[x - 1], above[x]);
 return file.buffer;
}

const crcLut = Uint32Array.from({length: 256}, (_, byte) => {
 for (let i = 0; i < 8; i++) byte = (byte >>> 1) ^ ((byte & 1) * 0xedb88320);
 return byte;
});

export function reliefPNGCRC(bytes) {
 let value = 0xffffffff;
 for (let i = 0; i < bytes.length; i++) value = crcLut[(value ^ bytes[i]) & 255] ^ (value >>> 8);
 return ~value >>> 0;
}

// Emit unfiltered 16-bit grayscale scanlines. One stored DEFLATE block per
// scanline keeps writes sequential and avoids an extra copy of the pixel map.
export function grayPNG16(heights, width, height) {
 checkMap(heights, width, height, 1);
 const rowBytes = 1 + width * 2;
 const streamBytes = 2 + height * (5 + rowBytes) + 4;
 const bytes = new Uint8Array(8 + 3 * 12 + 13 + streamBytes);
 bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
 const png = new DataView(bytes.buffer);
 let offset = 8;
 function chunk(type, size, write) {
  png.setUint32(offset, size);
  png.setUint32(offset + 4, type);
  const end = offset + 8 + size;
  write?.(offset + 8);
  png.setUint32(end, reliefPNGCRC(bytes.subarray(offset + 4, end)));
  offset = end + 4;
 }
 chunk(0x49484452, 13, start => { // IHDR
  png.setUint32(start, width);
  png.setUint32(start + 4, height);
  bytes[start + 8] = 16;
 });
 chunk(0x49444154, streamBytes, start => { // IDAT
  png.setUint16(start, 0x7801);
  let cursor = start + 2;
  let sum = 1, checksum = 0;
  for (let y = 0; y < height; y++) {
   bytes[cursor] = Number(y === height - 1);
   png.setUint16(cursor + 1, rowBytes, true);
   png.setUint16(cursor + 3, 65535 - rowBytes, true);
   cursor += 5;
   const first = cursor;
   cursor++; // Zero filter byte.
   for (let x = 0; x < width; x++) {
    png.setUint16(cursor, Math.round(clamp01(heights[y * width + x]) * 65535));
    cursor += 2;
   }
   for (let i = first; i < cursor; i++) {
    sum += bytes[i];
    checksum += sum;
   }
   sum %= 65521;
   checksum %= 65521;
  }
  png.setUint16(cursor, checksum);
  png.setUint16(cursor + 2, sum);
 });
 chunk(0x49454e44, 0); // IEND
 return bytes;
}
