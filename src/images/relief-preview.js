import {createStockRenderer} from '../simulation/stock-renderer.js';
import {stockMaterialId,stockSurfaceSample} from '../simulation/stock-materials.js';
import {sample} from './relief-core.js';

// The editor keeps the first image row at +Y. Use the same physical slopes
// and light direction for the editing canvas and the machining preview.
function paintRelief(pixels, source, dimensions, angle, dragging, material) {
  const {width, height, heights} = source;
  const dx = dimensions.widthMM / (width - 1);
  const dy = dimensions.heightMM / (height - 1);
  const unitX = dimensions.reliefMM / dx;
  const unitY = dimensions.reliefMM / dy;
  const lightX = Math.cos(angle), lightY = Math.sin(angle);
  const rimX = Math.max(1, Math.round(.8 / dx));
  const rimY = Math.max(1, Math.round(.8 / dy));
  const wood = stockMaterialId(material);
  const board = {nx: 1, ny: 1, dx: dimensions.widthMM, dy: dimensions.heightMM,
    x0: 0, y0: 0, bottom: 0, top: dimensions.baseMM + dimensions.reliefMM};
  for (let row = 0; row < height; row++) {
    const north = Math.max(row - 1, 0) * width;
    const south = Math.min(row + 1, height - 1) * width;
    const above = Math.max(row - rimY, 0) * width;
    const below = Math.min(row + rimY, height - 1) * width;
    for (let x = 0; x < width; x++) {
      const offset = row * width;
      const i = offset + x;
      const west = Math.max(x - 1, 0), east = Math.min(x + 1, width - 1);
      const slopeX = (heights[offset + west] - heights[offset + east]) * unitX / (east - west);
      const slopeY = (heights[south + x] - heights[north + x]) * unitY * width / (south - north);
      const diffuse = (slopeX * lightX + slopeY * lightY + .85) / Math.sqrt(1 + slopeX ** 2 + slopeY ** 2);
      let shade = .41 + .64 * Math.max(0, diffuse);
      if (!dragging) {
        // Darken recessed details over a local 0.8 mm neighbourhood. Nothing
        // from this lighting pass is written to the geometry or exported.
        const average = (heights[above + x] + heights[below + x] +
          heights[offset + Math.max(0, x - rimX)] + heights[offset + Math.min(width - 1, x + rimX)]) / 4;
        const recess = Math.max(0, average - heights[i]) * dimensions.reliefMM;
        shade /= 1 + Math.min(.8, recess * 1.5);
      }
      if (wood) {
        // Only used by the compatibility preview, never by the brush canvas.
        const position = [x * dx, (height - 1 - row) * dy, dimensions.baseMM + heights[i] * dimensions.reliefMM];
        const {base} = stockSurfaceSample(wood, position, 0, board);
        for (let j = 0; j < 3; j++) pixels[4 * i + j] = 255 * shade * Math.pow(base[j], .454545);
      } else {
        pixels[4 * i] = 219 * shade;
        pixels[4 * i + 1] = 185 * shade;
        pixels[4 * i + 2] = 143 * shade;
      }
      pixels[4 * i + 3] = 255;
    }
  }
}

export function renderReliefMap(canvas, source, dimensions, mode = 'shade', overlay = 0, angle = 0, dragging = false, material = 'default') {
  const {width, height, heights, reference} = source;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const pixels = image.data;
  if (mode === 'reference') {
    pixels.set(reference);
  } else if (mode === 'map' || mode === 'height') {
    for (let i = 0; i < heights.length; i++) {
      const start = 4 * i;
      pixels[start] = pixels[start + 1] = pixels[start + 2] = 255 * heights[i];
      pixels[start + 3] = 255;
    }
  } else {
    paintRelief(pixels, source, dimensions, angle, dragging, material);
  }
  if (overlay > 0 && mode !== 'reference') {
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = overlay * reference[i + 3] / 255;
      for (let channel = i; channel < i + 3; channel++) {
        pixels[channel] += alpha * (reference[channel] - pixels[channel]);
      }
    }
  }
  context.putImageData(image, 0, 0);
}

// The simulator consumes samples at cell centres measured from the lower left.
// Resample only the display copy. Reuse the same buffer so a brush stroke
// updates the affected stock tiles instead of rebuilding the entire model.
function updateDisplay(stock, data, width, height, dimensions, dragging) {
  const {widthMM, heightMM, reliefMM, baseMM} = dimensions;
  const budget = dragging ? 65536 : 360000;
  const scale = Math.min(1, Math.sqrt(budget / data.length));
  const nx = Math.max(2, Math.round(width * scale));
  const ny = Math.max(2, Math.round(height * scale));
  const dx = widthMM / nx, dy = heightMM / ny;
  // A thinner blank needs a fresh texture extent too (ply count and MDF skin).
  if (!stock || stock.nx !== nx || stock.ny !== ny || stock.dx !== dx || stock.dy !== dy || stock.top !== baseMM + reliefMM) {
    stock = {nx, ny, dx, dy, x0: -widthMM / 2, y0: -heightMM / 2, bottom: 0,
      heights: new Float32Array(nx * ny), revision: 0};
  }
  stock.top = baseMM + reliefMM;
  for (let y = 0; y < ny; y++) {
    const sourceY = (ny - 1 - y) * (height - 1) / (ny - 1);
    for (let x = 0; x < nx; x++) {
      const tone = scale === 1 ? data[sourceY * width + x] :
        sample(data, width, height, x * (width - 1) / (nx - 1), sourceY);
      stock.heights[y * nx + x] = baseMM + tone * reliefMM;
    }
  }
  stock.revision++;
  return stock;
}

export function displayProjection(stock, view, width, height, ratio = 1) {
  const {yaw, tilt, zoom} = view;
  const right = Math.cos(yaw), up = Math.sin(yaw);
  const horizontal = Math.cos(tilt), vertical = Math.sin(tilt);
  const span = Math.max(stock.nx * stock.dx, stock.ny * stock.dy, stock.top);
  const sx = stock.nx * stock.dx, sy = stock.ny * stock.dy;
  const scale = .86 * zoom * Math.min(width / sx, height / sy, 1.35 * Math.min(width, height) / span);
  return ([x, y, z]) => {
    const across = right * x - up * y;
    const along = up * x + right * y;
    const elevation = z - stock.top / 2;
    return [
      width / 2 + (view.panX ?? 0) * ratio + scale * across,
      height / 2 + (view.panY ?? 0) * ratio - scale * (horizontal * along + vertical * elevation),
      horizontal * elevation - vertical * along
    ];
  };
}

export function createReliefPreview(canvas, onContextLost) {
  const surface = canvas.ownerDocument.createElement('canvas');
  const options = {alpha: true, antialias: true, depth: true};
  let gpu;
  try {
    gpu = surface.getContext('webgl2', options) || surface.getContext('webgl', options);
  } catch {
    return null;
  }
  if (!gpu) return null;
  const renderer = createStockRenderer({canvas: surface});
  const context = canvas.getContext('2d');
  let stock = null, disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    surface.removeEventListener('webglcontextlost', unavailable);
    renderer.dispose();
    stock = null;
    gpu.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function unavailable() {
    if (disposed) return;
    dispose();
    onContextLost?.();
  }
  surface.addEventListener('webglcontextlost', unavailable);
  return {
    update(heights, width, height, dimensions, dragging = false) {
      if (!disposed) stock = updateDisplay(stock, heights, width, height, dimensions, dragging);
    },
    draw(view, angle, appearance = {}) {
      if (!stock || !canvas.clientWidth || !canvas.clientHeight) return;
      const ratio = Math.min(2, canvas.ownerDocument.defaultView?.devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
      if (w !== canvas.width) canvas.width = w;
      if (h !== canvas.height) canvas.height = h;
      context.clearRect(0, 0, w, h);
      const project = displayProjection(stock, view, w, h, ratio);
      const visual = appearance.material && appearance.material !== 'default'
        ? {...appearance, lightAngle: angle}
        : {material: 'default', lighting: 'raking', contrast: .92, lightAngle: angle};
      if (!renderer.draw(context, stock, project, w, h, visual)) unavailable();
    },
    dispose
  };
}
