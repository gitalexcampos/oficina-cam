import {rasterInkMask} from './raster-vector.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const pixelError = 'Pixels da imagem inválidos.';

function checkRaster(raster) {
 const {width, height, tones, alpha} = raster || {};
 if (![width, height].every(n => Number.isInteger(n) && n >= 1 && n <= 1024) ||
     tones?.length !== width * height || alpha?.length !== tones.length) throw Error(pixelError);
}

// One running sum per scan line. Transposing the result lets both axes use
// the same clipped-window rule, including when the radius exceeds a side.
function scanAverage(source, target, width, height, radius) {
 for (let y = 0; y < height; y++) {
  const start = y * width;
  let sum = 0, left = 0, right = 0;
  for (let x = 0; x < width; x++) {
   if (x > radius) sum -= source[start + left++];
   while (right <= x + radius && right < width) sum += source[start + right++];
   target[x * height + y] = sum / (right - left);
  }
 }
}

export function meanRasterBand(samples, width, height, radius, passes = 1) {
 if (!Number.isFinite(radius) || !Number.isInteger(passes) || passes < 1 || passes > 3 ||
     !Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
     width * height > 1600000 || samples?.length !== width * height) throw Error(pixelError);
 const output = new Float32Array(samples.length), scratch = new Float32Array(samples.length);
 const r = Math.max(1, Math.round(radius));
 for (let pass = 0; pass < passes; pass++) {
  scanAverage(pass ? output : samples, scratch, width, height, r);
  scanAverage(scratch, output, height, width, r);
 }
 return output;
}

function quantileBin(hist, count) {
 let total = 0;
 for (let i = 0; i < hist.length; i++) {
  total += hist[i];
  if (total >= count) return i;
 }
 return hist.length - 1;
}

// Guided local regression suppresses noise in flat areas without softening
// strong transitions as much as a blur. Reuse the two moment planes for a,b.
function normalizePhoto(source, width, height, scale) {
 const radius = Math.max(2, Math.round(3 * scale));
 const mean = data => meanRasterBand(data, width, height, radius);
 const b = mean(source), a = mean(source.map(v => v * v));
 for (let i = 0; i < a.length; i++) {
  const variance = Math.max(0, a[i] - b[i] * b[i]);
  const slope = variance / (variance + 196);
  a[i] = slope;
  b[i] *= 1 - slope;
 }
 const gradient = mean(a), normalized = mean(b), hist = new Uint32Array(8192);
 for (let i = 0; i < normalized.length; i++) {
  normalized[i] += gradient[i] * source[i];
  hist[clamp(Math.round(8 * normalized[i]) + 4096, 0, 8191)]++;
 }
 const valueAt = p => (quantileBin(hist, normalized.length * p) - 4096) / 8;
 const low = valueAt(.015), span = Math.max(60, valueAt(.985) - low);
 for (let i = 0; i < normalized.length; i++) {
  normalized[i] = clamp((normalized[i] - low) * 255 / span, 0, 255);
 }
 return normalized;
}

function photoResponse(source, width, height, scale, method) {
 const normalized = normalizePhoto(source, width, height, scale);
 const detail = meanRasterBand(normalized, width, height, 1);
 const medium = meanRasterBand(normalized, width, height, Math.max(1.4, 3.3 * scale), 2);
 const broad = meanRasterBand(normalized, width, height, 13 * scale, 3);
 const square = meanRasterBand(normalized.map(v => v * v), width, height, 13 * scale, 3);
 for (let i = 0; i < detail.length; i++) {
  const sigma = Math.sqrt(Math.max(0, square[i] - broad[i] * broad[i]));
  const tone = 128 - detail[i], structure = broad[i] - detail[i], line = medium[i] - detail[i];
  switch (method) {
   case 'mixed': detail[i] = .29 * tone + 1.04 * structure * (39 / (24 + sigma)) + .95 * line; break;
   case 'fine': detail[i] = 1.10 * line + .14 * structure * (36 / (20 + sigma)); break;
   case 'layers': detail[i] = .76 * tone + .56 * structure * (34 / (24 + sigma)) + .55 * line; break;
  }
 }
 return detail;
}

function softenBackground(response, width, height, scale, focus) {
 const [left, top, w, h] = focus;
 const soft = meanRasterBand(response, width, height, Math.max(1.1, 3.5 * scale), 2);
 for (let y = 0; y < height; y++) {
  const dy = ((y + .5) / height - top) / h - .5;
  for (let x = 0; x < width; x++) {
   const dx = ((x + .5) / width - left) / w - .5;
   const u = clamp((Math.hypot(dx, dy) - .55) / .45, 0, 1);
   const index = y * width + x;
   response[index] += (soft[index] - response[index]) * u * u * (3 - 2 * u);
  }
 }
}

// Keep physical speck removal and photo cleanup separate. Background uses
// eight neighbours so gaps connected to the outside diagonally stay open.
function cleanPhoto(mask, alpha, limit) {
 const {field, level, w, h, removedPixels} = mask;
 const visited = new Uint8Array(field.length), queue = new Int32Array(field.length);
 let spots = 0, holes = 0;
 for (let start = 0; start < field.length; start++) {
  if (visited[start]) continue;
  const ink = field[start] >= level;
  let count = 1, protectedGap = false;
  queue[0] = start;
  visited[start] = 1;
  for (let j = 0; j < count; j++) {
   const i = queue[j], x = i % w, y = Math.floor(i / w);
   if (!x || !y || x === w - 1 || y === h - 1 || alpha[i] < 255 || removedPixels[i]) protectedGap = true;
   for (let row = Math.max(0, y - 1); row <= Math.min(h - 1, y + 1); row++) {
    const r = ink && row !== y ? 0 : 1;
    for (let col = Math.max(0, x - r); col <= Math.min(w - 1, x + r); col++) {
     const other = row * w + col;
     if (!visited[other] && (field[other] >= level) === ink) {
      visited[other] = 1;
      queue[count++] = other;
     }
    }
   }
  }
  if (count >= limit || (!ink && protectedGap)) continue;
  for (let j = 0; j < count; j++) {
   field[queue[j]] = ink ? 0 : 255;
   if (ink) removedPixels[queue[j]] = 1;
  }
  if (ink) spots++;
  else holes++;
 }
 return {spots, holes};
}

export function preparePhotoInk(raster, widthMM, heightMM, {
 method = 'mixed', cut = method === 'mixed' ? 6.5 : method === 'fine' ? 6 : 13,
 cleanup = 10, focus, invert = false, minArea = 0
} = {}) {
 checkRaster(raster);
 if (!['mixed', 'fine', 'layers'].includes(method) || !Number.isFinite(cut) ||
     !Number.isFinite(cleanup) || cleanup < 0) throw Error('Confira o perfil, o corte e a limpeza da foto.');
 if (focus != null && (!Array.isArray(focus) || focus.length !== 4 || !focus.every(Number.isFinite) ||
     focus[0] < 0 || focus[1] < 0 || focus[2] <= 0 || focus[3] <= 0 ||
     focus[0] + focus[2] > 1 + 1e-12 || focus[1] + focus[3] > 1 + 1e-12)) {
  throw Error('Defina uma área de foco válida dentro da foto.');
 }
 const {width, height, tones, alpha} = raster, scale = Math.max(width, height) / 384;
 // Only neutralize hidden RGB. rasterInkMask applies partial opacity once.
 const source = new Float32Array(tones.length);
 let low = 255, high = 0;
 for (let i = 0; i < source.length; i++) {
  source[i] = alpha[i] ? tones[i] : invert ? 0 : 255;
  low = Math.min(low, source[i]);
  high = Math.max(high, source[i]);
 }
 if (low === high) throw Error('A foto não tem variação de tons suficiente. Escolha outro recorte ou use o modo de desenho.');
 const response = photoResponse(source, width, height, scale, method);
 if (focus) softenBackground(response, width, height, scale, focus);
 const output = new Uint8Array(tones.length);
 for (let i = 0; i < output.length; i++) output[i] = 255 - clamp(Math.round(128.25 + (response[i] - cut) * 3), 0, 255);
 const prepared = {width, height, tones: output, alpha};
 const mask = rasterInkMask(prepared, widthMM, heightMM, {threshold: 128, invert, minArea});
 const counts = cleanup ? cleanPhoto(mask, alpha, Math.max(3, cleanup * scale * scale)) : {spots: 0, holes: 0};
 return {mask, prepared, cut, ...counts};
}

export function suggestContour({tones, alpha}) {
 if (!tones || tones.length !== alpha?.length) return 'original';
 for (let i = 0; i < tones.length; i++) {
  if (alpha[i] && (alpha[i] < 255 || (tones[i] > 0 && tones[i] < 255))) return 'faithful';
 }
 return 'original';
}

// Maximize between-class variance, then take the midpoint of the winning
// means rather than a bin on the darker edge of a broad empty interval.
function inkThreshold({tones, alpha}, invert) {
 const hist = new Uint32Array(256);
 let total = 0;
 for (let i = 0; i < tones.length; i++) {
  const ink = Math.round((invert ? tones[i] : 255 - tones[i]) * alpha[i] / 255);
  hist[ink]++;
  total += ink;
 }
 let count = 0, sum = 0, best = 0, threshold = 128;
 for (let i = 0; i < 255; i++) {
  count += hist[i];
  sum += i * hist[i];
  const rest = tones.length - count;
  if (!count || !rest) continue;
  const a = sum / count, b = (total - sum) / rest;
  const score = count * rest * (a - b) ** 2;
  if (score > best) {
   best = score;
   threshold = clamp(Math.round((a + b) / 2), 1, 254);
  }
 }
 return threshold;
}

function paperContrast({width, tones, alpha}) {
 const hist = new Uint32Array(256), edges = new Uint8Array(tones.length);
 let count = 0;
 for (let i = Number(width) + 1; i < tones.length; i++) {
  if (i % width === 0 || alpha[i] < 240 || alpha[i - 1] < 240 || alpha[i - width] < 240) continue;
  edges[i] = Math.max(Math.abs(tones[i] - tones[i - width]), Math.abs(tones[i] - tones[i - 1]));
  hist[Number(edges[i])]++;
  count++;
 }
 let contrast = 255;
 for (let tail = 0; contrast > 25; contrast--) {
  tail += hist[contrast];
  if (tail >= .0025 * count) break;
 }
 return {edges, contrast: Math.min(95, contrast)};
}

// Estimate local ink/paper levels only at nodes with a visible boundary.
// A broad fill between boundaries must not get mistaken for its own background.
function paperLevels(raster) {
 const {width, height, tones, alpha} = raster;
 const {edges, contrast} = paperContrast(raster);
 const step = Math.max(9, Math.round(Math.max(width, height) / (contrast < 65 ? 38 : 21)));
 const columns = Math.ceil(width / step) + 1, rows = Math.ceil(height / step) + 1;
 const size = rows * columns, hist = new Uint32Array(256);
 const low = new Float32Array(size), high = new Float32Array(size), mean = new Float32Array(size);
 const ranges = [], queue = [];
 for (let k = 0; k < size; k++) {
  const x = k % columns * step, y = Math.floor(k / columns) * step;
  let n = 0, sum = 0, edge = 0;
  hist.fill(0);
  for (let row = Math.max(0, y - step); row < Math.min(height, y + step); row++) {
   for (let col = Math.max(0, x - step); col < Math.min(width, x + step); col++) {
    const i = row * width + col;
    if (alpha[i] < 240) continue;
    hist[Number(tones[i])]++;
    n++;
    sum += tones[i];
    edge = Math.max(edge, edges[i]);
   }
  }
  mean[k] = n ? sum / n : 255;
  if (!n || edge <= .44 * contrast) continue;
  const darkest = quantileBin(hist, .015 * n), lightest = quantileBin(hist, .985 * n);
  if (lightest - darkest <= .66 * contrast) continue;
  let mass = 0, subtotal = 0;
  for (let tone = 0; tone < (darkest + lightest) / 2; tone++) {
   mass += hist[tone];
   subtotal += hist[tone] * tone;
  }
  if (!mass || mass === n) continue;
  const ink = subtotal / mass, paper = (sum - subtotal) / (n - mass);
  if (paper - ink <= .52 * contrast) continue;
  low[k] = ink;
  high[k] = paper;
  ranges.push(paper - ink);
  queue.push(k);
 }
 if (!ranges.length) return null;
 ranges.sort((a, b) => a - b);
 const span = ranges[Math.floor(ranges.length / 2)];
 for (let i = 0; i < queue.length; i++) {
  const k = queue[i], midpoint = (low[k] + high[k]) / 2;
  const x = k % columns;
  for (const j of [x ? k - 1 : -1, x + 1 < columns ? k + 1 : -1, k - columns, k + columns]) {
   if (j < 0 || j >= size || high[j] > low[j]) continue;
   low[j] = mean[j] < midpoint ? mean[j] : mean[j] - span;
   high[j] = low[j] + span;
   queue.push(j);
  }
 }
 return {low, high, columns, step};
}

function paperRaster(raster, {low, high, columns, step}) {
 const {width, height, tones, alpha} = raster;
 const output = new Uint8ClampedArray(tones.length);
 for (let y = 0; y < height; y++) {
  const v = y / step, row = Math.floor(v), dy = v - row;
  for (let x = 0; x < width; x++) {
   const u = x / step, col = Math.floor(u), dx = u - col;
   const k = row * columns + col, next = k + columns;
   const sample = map => (1 - dy) * (map[k] * (1 - dx) + map[k + 1] * dx) +
    dy * (map[next] * (1 - dx) + map[next + 1] * dx);
   const a = sample(low), b = sample(high), i = y * width + x;
   output[i] = alpha[i] ? 255 * (tones[i] - a) / Math.max(1, b - a) : 255;
  }
 }
 return {width, height, tones: output, alpha};
}

export function prepareDrawingInk(raster, widthMM, heightMM, {
 preparation = 'original', threshold = 128, invert = false, minArea = 0
} = {}) {
 checkRaster(raster);
 if (!['original', 'paper', 'auto'].includes(preparation)) throw Error('Escolha uma preparação de desenho válida.');
 if (preparation === 'auto') threshold = inkThreshold(raster, invert);
 const levels = preparation === 'paper' ? paperLevels(raster) : null;
 const prepared = levels ? paperRaster(raster, levels) : raster;
 const mask = rasterInkMask(prepared, widthMM, heightMM, {threshold, invert, minArea});
 return {mask, prepared, threshold, lowContrast: preparation === 'paper' && !levels};
}
