// @ts-check
// Replay the real 1x continuation after finish inspection using captured host ticks.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const pair = require('./viewport-pair.cjs');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');
const {inputs} = require('./region-resume-ui.cjs');

const digests = {
 'region-tablet-finish-resume': 'c5f9a4e8059e80904d6351b2f0614019e3c718d625934d4afe696a97fbcdfa38',
 'region-tablet-finish': '376921e6275a56734a2a6191a33056905da78d054f0be3e6f292b2bf82ac34ed',
 'region-resume': '5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773'
};
const flow = 'region-tablet-finish-resume';
const root = name => resolve('artifacts/131', name, 'reference');
const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});

function reference(name) {
 const raw = fs.readFileSync(join(root(name), 'report.json'));
 assert.equal(hash(raw), digests[name], name);
 const data = JSON.parse(raw);
 assert.equal(data.sha, sha);
 assert.equal(data.producer, script('assembly-reference'));
 assert.equal(data.script, script(name));
 return data;
}

const ref = reference(flow);
const finish = reference('region-tablet-finish');
const prefix = reference('region-resume');
for (const other of [finish, prefix]) {
 assert.equal(other.bundle, ref.bundle);
 assert.equal(other.browser, ref.browser);
}
const only = process.env.OFICINA_ONLY;
const runs = ref.runs.filter(run => run.hasTouch && (!only || run.mode === only));
assert.ok(runs.length);

function linked(source, run) {
 const match = source.runs.find(item => item.mode === run.mode && item.op === run.op);
 assert.ok(match?.passed && match.hasTouch && !match.errors.length, run.mode);
 assert.deepEqual([match.width, match.height], [run.width, run.height]);
 return match;
}

function feedFile(run, original, last) {
 const sameSegments = run.setup.motion;
 const sealed = original.setup.motion;
 assert.equal(sealed.length, 32);
 assert.deepEqual(sameSegments, sealed, 'real motion and timing profile');
 assert.deepEqual(run.segments, original.segments, 'real segment metadata');
 const tail = sameSegments.slice(3, 31);
 assert.equal(tail.length, 28);
 assert.ok(tail.every(segment => segment.kind === 'cut' && !segment.arc));
 assert.equal(sameSegments.findIndex(segment => segment.arc), 31);
 assert.ok(last.target < tail.at(-1).end && run.trace.frames.every(row => row.requestedTarget < tail.at(-1).end),
  'publication exceeded the admitted linear prefix');
 const [[file, text]] = inputs(original);
 assert.equal(file, run.mode + '.feeds');
 assert.equal(text.trimEnd().split(' ').length, 28 * 16);
 return {file, text, hash: hash(text)};
}

function workspace(run) {
 return [0, 100, run.width, run.height - 130];
}

function rowProject(row) {
 const {revision, edits, version} = row.project;
 return [revision, edits, version];
}

function box(run, row) {
 if (row.playBox === undefined && row.rect === undefined) return null;
 assert.ok(Array.isArray(row.playBox) && row.playBox.length === 4 && row.rect?.length === 4);
 const [left, top] = workspace(run);
 const [canvasX, canvasY] = row.rect;
 const [x, y, w, h] = row.playBox;
 assert.ok(w > 0 && h > 0);
 return [canvasX - left + x, canvasY - top + y, w, h];
}

function observable(run, row) {
 const kind = ['ready', 'dwell', 'plunge', 'cut'].indexOf(row.kind);
 assert.ok(kind >= 0, row.kind);
 const hit = row.hit;
 const values = [
  row.target, row.last, row.time, +row.playing, +row.paused, kind, row.index, ...row.position, row.revision,
  row.volume, row.progress, hit ? +hit.collision : -1, hit?.fraction ?? -1, hit?.gap ?? -1, row.speed,
  +row.acknowledged, ...(box(run, row) ?? [null, null, null, null]), ...rowProject(row), row.nx, row.ny
 ];
 assert.equal(values.length, 27);
 assert.ok(values.every(value => value === null || Number.isFinite(value)));
 const labels = [...row.texts.slice(0, 5), row.alertTitle, row.alertHit, row.texts[5], row.contact];
 assert.equal(labels.length, 9);
 assert.ok(labels.every(label => typeof label === 'string'));
 return {values, labels};
}

function stock(row) {
 assert.deepEqual([row.nx, row.ny], [576, 576]);
 assert.ok(typeof row.heightsFile === 'string', 'missing complete published height buffer');
 const bytes = fs.readFileSync(join(root(flow), row.heightsFile));
 assert.equal(bytes.length, 331776 * 8);
 assert.equal(hash(bytes), row.heights);
 return row.heights;
}

function prepare(run) {
 assert.ok(run.passed && run.op === 'parallel' && !run.errors.length);
 assert.deepEqual(run.reference, {finishHash: digests['region-tablet-finish'], resumeHash: digests['region-resume']});
 const [stop, settled] = run.states;
 assert.equal(run.states.length, 2);
 const {start, frames, ticks, reason} = run.trace;
 assert.equal(reason, 'second-stop');
 assert.deepEqual(run.trace.clickTypes, ['touch']);
 assert.deepEqual(run.trace.clicks, [{trusted: true, paused: true, playing: false, time: stop.time}]);
 assert.ok(start && frames.length && ticks.length === frames.length);
 assert.ok(ticks.every((tick, i) => Number.isFinite(tick) && tick > (ticks[i - 1] ?? 0)));
 const known = linked(finish, run).states.find(state => state.state === 'inspect-finish');
 assert.ok(known?.clock.paused);
 assert.deepEqual([stop.time, stop.target, stop.paused, stop.heights, stop.position, ...rowProject(stop)],
  [known.clock.time, known.clock.target, true, known.stock.heights.hash, known.position,
   known.project.revision, known.project.edits, known.project.version]);
 assert.ok(!stop.playing && !stop.acknowledged);
 assert.ok(start.playing && !start.paused && start.acknowledged);
 assert.deepEqual([start.time, start.target, start.last, start.heights], [stop.time, stop.target, 0, stop.heights]);
 const tail = frames.at(-1);
 assert.ok(tail.paused && !tail.playing && !tail.acknowledged && tail.hit?.collision);
 const collapsedFields = ['time', 'target', 'playing', 'paused', 'acknowledged', 'last', 'heights',
  'revision', 'volume', 'hit', 'index', 'position', 'nx', 'ny', 'project', 'texts', 'alertTitle', 'alertHit', 'contact'];
 for (const field of collapsedFields) assert.deepEqual(tail[field], settled[field], 'settled ' + field);
 const [left, top, width, height] = workspace(run);
 assert.deepEqual(run.tape.map(item => [item.state, item.type, item.control, item.selector]),
  [['inspect-finish', 'tap', 'inspect', '#sim-inspect'], ['resume', 'tap', 'play', '#sim-play']]);
 const lines = run.tape.map((item, i) => {
  const [x, y] = [item.center[0] - left, item.center[1] - top];
  assert.ok(x >= 0 && x < width && y >= 0 && y < height, item.state);
  return [i ? 'start' : 'inspect', 'tap', x, y].join(' ');
 });
 let prev = start;
 for (const [i, row] of frames.entries()) {
  assert.ok(prev.playing, 'unexpected extra publication');
  const tick = row.paused ? row.lastDraw : row.last;
  assert.equal(ticks[i], tick, 'real host timestamp ' + i);
  const dt = prev.last ? Math.min(.1, (tick - prev.last) / 1000) : 0;
  const requested = Math.abs(prev.target - prev.time) >= 1e-7 ? prev.target : prev.target + dt;
  assert.equal(row.requestedTarget, requested, 'host target ' + i);
  assert.ok(row.time >= prev.time && row.time <= requested);
  assert.equal(row.target, row.paused ? row.time : requested);
  assert.ok(row.revision >= prev.revision && row.volume >= prev.volume);
  lines.push('tick tick ' + tick);
  prev = row;
 }
 const feed = feedFile(run, linked(prefix, run), tail);
 const rows = [stop, start, ...frames];
 for (const row of rows) {
  assert.equal(row.speed, 1);
  assert.deepEqual(rowProject(row), rowProject(stop));
  observable(run, row);
  stock(row);
 }
 observable(run, settled);
 stock(settled);
 assert.ok(stop.shot && settled.shot && box(run, stop) && box(run, settled));
 return {actions: lines.join('\n') + '\n', feed, rows, settled};
}

function image(run, row, name) {
 const png = fs.readFileSync(join(root(flow), row.shot.file));
 assert.equal(hash(png), row.shot.hash);
 const source = PNG.sync.read(png);
 assert.deepEqual([source.width, source.height], [run.width, run.height]);
 const [x, y, width, height] = workspace(run);
 const out = new PNG({width, height});
 PNG.bitblt(source, out, x, y, width, height, 0, 0);
 const left = PNG.sync.write(out);
 const result = pair({ref: () => left, get, put, hash, PNG}, 'Finish-Resume', name, {file: row.shot.file, hash: hash(left)});
 return {...result, differentFraction: result.different / (width * height)};
}

const prepareOnly = process.argv.includes('--prepare');
const probe = process.argv.includes('--probe');
const web = process.argv.includes('--web-samples');
const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
const runsOut = [];
for (const run of runs) {
 const stem = run.mode + '-finish-resume';
 const source = prepare(run);
 if (prepareOnly) {
  if (fs.existsSync(join(dir, source.feed.file))) assert.equal(get(source.feed.file).toString(), source.feed.text);
  else put(source.feed.file, source.feed.text);
  put(stem + '.actions', source.actions);
  console.log(run.mode, source.rows.length, hash(source.actions), source.feed.hash);
  continue;
 }
 assert.equal(get(source.feed.file).toString(), source.feed.text);
 assert.equal(get(stem + '.actions').toString(), source.actions);
 assert.ok(!fs.existsSync(join(dir, stem + '.' + route + '.yield')), 'controlled yield cannot prove automatic continuation');
 const lines = get(stem + '.' + route + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
 assert.equal(lines.length, source.rows.length, 'publication count ' + run.mode);
 const rows = lines.map((line, i) => {
  const parts = line.split('|');
  assert.equal(parts.length, 2, 'physical input row ' + i);
  const tokens = parts[0].split(' ');
  const actual = tokens.map(Number);
  assert.equal(actual.length, 27);
  assert.ok(tokens.every(Boolean) && actual.every(Number.isFinite));
  const labels = parts[1].split('\t');
  assert.equal(labels.length, 9);
  const last = i === lines.length - 1;
  const published = source.rows[i];
  const expectedRow = last ? source.settled : published;
  const wanted = observable(run, expectedRow);
  const unverified = wanted.values.flatMap((value, j) => value === null ? [j] : []);
  if (unverified.length) assert.deepEqual(unverified, [18, 19, 20, 21], 'unexpected missing reference fields');
  const differences = wanted.values.flatMap((value, j) => value === null || value === actual[j] ? [] : [[j, value, actual[j]]]);
  differences.push(...wanted.labels.flatMap((label, j) => (label === labels[j] ? [] : [['text' + j, label, labels[j]]])));
  const name = stem + '-' + i + '.' + route;
  const buffer = get(name + (web ? '.sha256' : '.bin'));
  if (!web) assert.equal(buffer.length, 331776 * 8, name);
  const heights = web ? buffer.toString() : hash(buffer);
  if (heights !== expectedRow.heights) differences.push(['heights', expectedRow.heights, heights]);
  const row = {i, values: actual, labels, heights, differences, unverified};
  if (unverified.length) console.log('GAP', run.mode, route, i, 'no measured transient play box', unverified.join(', '));
  if (last) row.publicationBox = {published: box(run, published), settled: box(run, expectedRow)};
  if (!probe && (i === 0 || last)) row.shot = image(run, expectedRow, name);
  if (differences.length) console.log('DRIFT', run.mode, route, i, differences);
  return row;
 });
 if (!probe) assert.equal(rows.filter(row => row.shot).length, 2);
 runsOut.push({mode: run.mode, route, feed: source.feed.hash, rows});
}
if (!prepareOnly && !probe) {
 const report = {sha, flow: 'finish-resume', references: Object.values(digests), runs: runsOut};
 put(['finish-resume', only || 'all', route].join('-') + '.json', JSON.stringify(report, null, 2) + '\n');
}
assert.equal(runsOut.flatMap(run => run.rows).filter(row => row.differences.length).length, 0, 'divergent publication');
