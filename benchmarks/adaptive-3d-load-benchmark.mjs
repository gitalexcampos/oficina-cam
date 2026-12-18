// Run with --compare to audit both planners. --adaptive runs only the trial.
// Optional --case=square, --fine and --load=0.4 select a part and settings.
// --exact adds G61 timing for the reference. --json emits a single array.
// --examples=directory writes portable projects instead of running the audit.
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {demoAdaptive3D} from '../src/cam/adaptive/adaptive-3d.js';
import {generate, gcodeLines, fromWork} from '../src/cam/engine.js';
import {defaultMachineProfile} from '../src/machines/machine-profile.js';
import {createStock, motionPlan, removeSweep, simulationTimingSummary, sweptHeight} from '../src/simulation/simulation.js';
import {parseProject, serializeProject} from '../src/projects/project.js';
import {sweptIndex} from '../tests/helpers/adaptive-2d-benchmark-fixtures.mjs';
import {ncDuration, ncMotionRecords} from '../tests/helpers/nc-test-parser.mjs';

const {values} = parseArgs({options: {
  adaptive: {type: 'boolean'}, compare: {type: 'boolean'}, fine: {type: 'boolean'},
  fixed: {type: 'boolean'}, exact: {type: 'boolean'}, json: {type: 'boolean'}, examples: {type: 'string'},
  case: {type: 'string'}, load: {type: 'string', default: '0.8'}
}});
const settings = {
  operation: 'adaptive3d', tool: 'flat', diameter: 4, flute: 20, step: 1, resolution: .3,
  feed: 800, plunge: 120, rpm: 12000, safe: 10, depth: 2, allowance: .2,
  marginX: 0, marginY: 0, top: 0, direction: 'x', areaMode: 'stock',
  meshMode: values.fixed ? 'fixed' : 'adaptive', meshTolerance: .1,
  adaptiveLoad: Number(values.load), adaptiveFineStep: values.fine ? 1 : 0,
  adaptiveHelixDiameter: 2, adaptiveRampAngle: 3,
  limitTopRef: 'stock-top', limitTopOffset: 0, limitBottomRef: 'model-bottom', limitBottomOffset: 0
};
const radius = settings.diameter / 2;
assert.equal(radius, 2, 'sweptIndex is calibrated for a 4 mm flat cutter');
const angleStep = 2, sampleStep = .05;
const target = Math.acos(1 - settings.adaptiveLoad / radius) * 180 / Math.PI;
// A frontal sector contributes the width of its projection perpendicular to
// travel. For a uniform axial depth, this width times the depth is dV/ds.
const projectedWidths = Array.from({length: 180 / angleStep}, (_, k) => {
  const low = (k * angleStep - 90) * Math.PI / 180;
  return radius * (Math.sin(low + angleStep * Math.PI / 180) - Math.sin(low));
});

function rectangle(x0, y0, x1, y1, z) {
  return [[x0,y0,z], [x1,y0,z], [x1,y1,z], [x0,y1,z]];
}

function quad(triangles, a, b, c, d) {
  triangles.push([...a,...b,...c], [...a,...c,...d]);
}

function band(triangles, inner, outer) {
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    quad(triangles, inner[i], outer[i], outer[j], inner[j]);
  }
}

function pyramid() {
  const triangles = [], top = rectangle(14,12,18,16,0), foot = rectangle(8,6,24,22,-6);
  quad(triangles, ...top);
  band(triangles, top, foot);
  band(triangles, foot, rectangle(0,0,32,28,-6));
  return {size: [32,28,6], triangles};
}

function pocket(round) {
  const ring = r => Array.from({length: 96}, (_, i) => {
    const a = i * Math.PI / 48;
    return [12 + r * Math.cos(a), 12 + r * Math.sin(a), 0];
  });
  const triangles = [], inner = round ? ring(9) : rectangle(3,3,21,21,0);
  const outer = inner.map(([x,y]) => {
    const scale = 12 / Math.max(Math.abs(x-12), Math.abs(y-12));
    return [12 + (x-12)*scale, 12 + (y-12)*scale, 0];
  });
  const bottom = inner.map(([x,y]) => [x,y,-4]);
  for (let i = 0; i < inner.length; i++) {
    triangles.push([12,12,-4,...bottom[i],...bottom[(i+1) % inner.length]]);
  }
  band(triangles, inner, outer);
  band(triangles, bottom, inner);
  return {size: [24,24,4], triangles};
}

function islands() {
  // Two flat-topped bosses with sloped flanks. The free channel between
  // them narrows from 9 to 5 mm as the cutting plane moves downward.
  const triangles = [];
  for (const x of [0,17]) {
    const top = rectangle(x+4,8,x+12,16,0), foot = rectangle(x+2,6,x+14,18,-4);
    quad(triangles, ...top);
    band(triangles, top, foot);
    band(triangles, foot, rectangle(x,0,x+17,24,-4));
  }
  return {size: [34,24,4], triangles};
}
const cases = {demo: demoAdaptive3D, pyramid, square: () => pocket(false), circle: () => pocket(true), islands};

function writeExample(key, model) {
  const names = {demo: 'Ilha curva', pyramid: 'Pirâmide', square: 'Bolso quadrado',
    circle: 'Bolso circular', islands: 'Duas ilhas'};
  const setup = {marginX: 0, marginY: 0, bottomMargin: 0, top: 0,
    originRef: 'stock', originPoint: 0, originZ: 'stock-top', originAxis: 'x+'};
  const parameters = {...settings, ...setup, adaptiveEngagement: true};
  const operation = {name: 'Adaptativo 3D · ' + names[key], toolNumber: 1, parameters};
  const project = serializeProject({
    name: operation.name, modelName: names[key], setup, originalModel: model,
    draft: {...operation, editingId: 1}, operations: [{...operation, id: 1, selected: true}],
    tools: [{...parameters, name: 'Topo reto Ø4 mm', toolNumber: 1}]
  });
  const opened = parseProject(project);
  assert.ok(opened.draft.parameters.adaptiveEngagement && opened.operations[0].parameters.adaptiveEngagement);
  assert.deepEqual(opened.originalModel, model);
  mkdirSync(values.examples, {recursive: true});
  const file = join(values.examples, key + '.ofcam');
  writeFileSync(file, project, {flag: 'wx'});
  return {name: key, file};
}

// Sample the remaining stock immediately before each NC move. A cell hit by
// an earlier pass starts at its current height, including on wall step-ups.
function axialDepth(stock, a, b) {
  const {x0, y0, nx, ny, dx, dy, heights} = stock;
  const left = Math.max(0, Math.ceil((Math.min(a[0],b[0])-radius-x0) / dx - .5));
  const right = Math.min(nx-1, Math.floor((Math.max(a[0],b[0])+radius-x0) / dx - .5));
  const bottom = Math.max(0, Math.ceil((Math.min(a[1],b[1])-radius-y0) / dy - .5));
  const top = Math.min(ny-1, Math.floor((Math.max(a[1],b[1])+radius-y0) / dy - .5));
  let peak = 0;
  for (let j = bottom; j <= top; j++) {
    for (let i = left; i <= right; i++) {
      const height = heights[j*nx+i];
      if (height <= Math.min(a[2],b[2]) + peak) continue;
      const cut = sweptHeight(x0+(i+.5)*dx, y0+(j+.5)*dy, a, b, radius, false);
      peak = Math.max(peak, height - cut);
    }
  }
  return peak;
}

// A cutter at or below a given Z clears its footprint at that Z. Clip ramps
// at the exact crossing and keep the history of deeper cuts for step-ups.
// No planner stock masks, progress certificates or load estimates are used.
function recordSweep(planes, a, b) {
  for (const [z, index] of planes) {
    if (Math.min(a[2], b[2]) > z + 1e-8) continue;
    if (Math.max(a[2], b[2]) <= z + 1e-8) {
      index.add(a,b);
      continue;
    }
    const t = (z - a[2]) / (b[2] - a[2]);
    const crossing = a.map((value, i) => value + t * (b[i] - value));
    if (a[2] > z) index.add(crossing,b);
    else index.add(a,crossing);
  }
}

function measure(model, adaptive) {
  const p = {...settings};
  if (adaptive) p.adaptiveEngagement = true;
  const start = performance.now(), result = generate(model,p);
  const generationMs = Math.round(performance.now() - start);
  const nc = ncMotionRecords(gcodeLines(result)), plan = motionPlan(result);
  const ncSeconds = ncDuration(gcodeLines(result));
  assert.equal(nc.moves.length, plan.segments.length);
  assert.ok(Math.abs(ncSeconds - plan.duration) < 1e-5, 'NC and simulation times differ');
  const machine = defaultMachineProfile();
  const machineSeconds = simulationTimingSummary(result, machine).duration;
  let exactMachineSeconds;
  if (values.exact && !adaptive) {
    const exact = {...result, p: {...result.p, pathControl: 'exact'}};
    exactMachineSeconds = simulationTimingSummary(exact, machine).duration;
  }
  const stock = createStock(result), planes = new Map();
  for (const segment of plan.segments) {
    if (segment.kind === 'cut' && segment.a[2] === segment.b[2]) {
      const z = segment.b[2];
      if (!planes.has(z)) planes.set(z, sweptIndex());
    }
  }
  const histogram = new Float64Array(181);
  const widthHistogram = new Float64Array(1 + Math.ceil(p.diameter * 1000));
  let projectedPeakMm = 0, projectedPeakAt = null, projectedOverSeconds = 0;
  let rapidMm = 0, feedMm = 0, rapidRemoved = 0, retracts = 0, entrySeconds = 0;
  let axialPeakMm = 0, plungePeakMm = 0;
  let peak = 0, peakAt = null, contactSeconds = 0, overSeconds = 0;
  let a = fromWork(nc.start, result.origin);
  for (const [i, [mode, x, y, z, feed]] of nc.moves.entries()) {
    const segment = plan.segments[i], b = fromWork([x,y,z], result.origin);
    assert.ok(b.every((value, k) => Math.abs(value - segment.b[k]) < 1e-7));
    assert.equal(mode === 'G0', segment.kind === 'rapid');
    assert.equal(feed, segment.feed);
    const duration = segment.end - segment.start, distance = duration * feed / 60;
    const before = stock.removed;
    if (mode !== 'G0') {
      const depth = axialDepth(stock, a, b);
      axialPeakMm = Math.max(axialPeakMm, depth);
      if (segment.kind === 'plunge') plungePeakMm = Math.max(plungePeakMm, depth);
    }
    removeSweep(stock,a,b,p);
    if (mode === 'G0') {
      rapidRemoved += stock.removed - before;
      if (b[2] > a[2] + 1e-8) retracts++;
      rapidMm += distance;
      a = b;
      continue;
    }
    feedMm += distance;
    // A helix includes the leveling orbit. Classify the row, never the
    // segment feed, so slowing a loaded lateral cut cannot hide a peak.
    if (segment.kind === 'plunge' || result.pathRampEnds[segment.pathIndex] > 0 ||
        Math.abs(b[2] - a[2]) > 1e-8) {
      entrySeconds += duration;
    } else {
      const index = planes.get(segment.b[2]);
      const dx = b[0] - a[0], dy = b[1] - a[1], heading = Math.atan2(dy,dx);
      const steps = Math.ceil(distance / sampleStep), seconds = duration / steps;
      const offsets = Array.from({length: 180 / angleStep}, (_, k) => {
        const angle = heading + ((k + .5) * angleStep - 90) * Math.PI / 180;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
      });
      for (let j = 0; j < steps; j++) {
        const t = (j + .5) / steps, u = a[0] + t * dx, v = a[1] + t * dy;
        let angle = 0, width = 0;
        for (let k = 0; k < offsets.length; k++) {
          const [vx,vy] = offsets[k];
          const qx = u + vx, qy = v + vy;
          if (qx < 0 || qx > model.size[0] || qy < 0 || qy > model.size[1]) continue;
          if (!index.has(qx,qy)) {
            angle += angleStep;
            width += projectedWidths[k];
          }
        }
        histogram[angle] += seconds;
        if (angle > 0) {
          contactSeconds += seconds;
          widthHistogram[Math.round(width * 1000)] += seconds;
          if (width > p.adaptiveLoad + 1e-9) projectedOverSeconds += seconds;
          if (width > projectedPeakMm) {
            projectedPeakMm = width;
            projectedPeakAt = [u,v,b[2]];
          }
        }
        if (angle > target + angleStep) overSeconds += seconds;
        if (angle > peak) {
          peak = angle;
          peakAt = [u,v,b[2]];
        }
      }
    }
    recordSweep(planes,a,b);
    a = b;
  }
  assert.ok(rapidRemoved < 1e-7, 'G0 removed ' + rapidRemoved + ' mm³');
  assert.ok(contactSeconds > 0 && stock.removed > 0, 'No horizontal material removal');
  if (adaptive) {
    assert.equal(result.adaptive3d.strategy, 'engagement');
    assert.ok(peak <= target + angleStep, 'Lateral engagement exceeded target at ' + peakAt);
    assert.ok(projectedPeakMm <= p.adaptiveLoad + radius*angleStep*Math.PI/180,
      'Projected width exceeded the radial target at ' + projectedPeakAt);
    assert.ok(axialPeakMm <= p.depth + .001, 'Axial engagement exceeded stepdown');
    assert.ok(plungePeakMm < 1e-7, 'Vertical plunge removed stock');
  }
  const airSeconds = histogram[0];
  histogram[0] = 0;
  let elapsed = 0;
  const p95 = histogram.findIndex(seconds => (elapsed += seconds) >= contactSeconds * .95);
  elapsed = 0;
  const projectedP95Mm = widthHistogram.findIndex(seconds => (elapsed += seconds) >= contactSeconds * .95) / 1000;
  const mean = histogram.reduce((sum, seconds, angle) => sum + seconds*angle, 0) / contactSeconds;
  const variance = histogram.reduce((sum, seconds, angle) => sum + seconds*(angle-mean)**2, 0) / contactSeconds;
  // A single angular bin of tolerance on both boundaries matches the peak test.
  const nearSeconds = histogram.reduce((sum, seconds, angle) =>
    angle >= .75*target - angleStep && angle <= target + angleStep ? sum + seconds : sum, 0);
  return {
    strategy: result.adaptive3d.strategy, generationMs, ncSeconds, machineSeconds, exactMachineSeconds,
    incomplete: result.adaptive3d.unreachableContours, residualPercent: result.adaptive3d.residualPercent,
    segments: nc.moves.length,
    feedMm, rapidMm, retracts, removedMm3: stock.removed, rapidRemovedMm3: rapidRemoved,
    axialPeakMm, plungePeakMm, mean, standardDeviation: Math.sqrt(variance),
    nearTargetPercent: 100 * nearSeconds / contactSeconds,
    projectedPeakMm, projectedPeakAt, projectedP95Mm,
    projectedOverPercent: 100 * projectedOverSeconds / contactSeconds,
    entrySeconds, airSeconds, contactSeconds, target, peak, peakAt, p95,
    overSeconds, overPercent: 100 * overSeconds / contactSeconds, fullSlotSeconds: histogram[180]
  };
}

function evaluate(name) {
  assert.ok(Object.hasOwn(cases,name), 'Unknown case ' + name);
  const model = cases[name]();
  if (values.examples) return writeExample(name, model);
  const report = {
    name, meshMode: settings.meshMode, loadMm: settings.adaptiveLoad, fineMm: settings.adaptiveFineStep,
    angleStep, sampleStep
  };
  if (!values.adaptive || values.compare) report.contour = measure(model, false);
  if (values.adaptive || values.compare) report.adaptive = measure(model, true);
  return report;
}

const names = values.case ? [values.case] : Object.keys(cases);
const print = data => console.log(JSON.stringify(data, (_, value) =>
  typeof value === 'number' ? +value.toFixed(4) : value));
if (values.json) print(names.map(evaluate));
else for (const name of names) print(evaluate(name));
