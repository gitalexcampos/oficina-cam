// @ts-check
// REG-ZERO-34. Only toggle tree disclosures or move focus in the frozen classic workspace.
// Keep the camera, project, timeline, active simulation and safety monitor from REG-ZERO-33.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const {endianness} = require('node:os');
const selectors = {
 treeHeading: '.tree-heading', treeTitle: '.tree-heading strong', treeUnits: '#tree-units',
 rootDetails: '.tree-root', unit: '#project-unit', unitLabel: '#project-unit-label', configurationHeading: '.configuration-heading',
 configurationImport: '#configuration-import', configurationNew: '#configuration-new', configList: '#configuration-list',
 config: '.configuration-row[data-active="true"] .configuration-select',
 configMark: '.configuration-row[data-active="true"] .configuration-mark',
 configLabel: '.configuration-row[data-active="true"] .configuration-label',
 configOffset: '.configuration-row[data-active="true"] .configuration-link',
 configCount: '.configuration-row[data-active="true"] .configuration-count',
 configMore: '.configuration-row[data-active="true"] .configuration-more', configContent: '#configuration-content',
 configMenu: '#configuration-menu', processorLabel: '.project-tree .tree-static',
 modelDetails: 'details:has(> #tree-models-heading)', modelsMore: '#tree-models-heading + .touch-context',
 singleModel: '#tree-model', modelTree: '.asm-tree', modelMore: '.asm-tree [data-instance="i1"] + .touch-context',
 modelMenu: '.asm-menu', addModel: '#asm-add', operationDetails: '#operations-folder', count: '#tree-count',
 empty: '#program-empty', draftList: '#draft-list', draftOpen: '.draft-open', draftMore: '.draft-row button:nth-child(2)',
 draftDiscard: '.draft-row button:nth-child(3)', draftTitle: '.draft-open strong', draftText: '.draft-open small',
 recalculate: '#program-recalculate', projectTabs: '#project-tabs', activeTab: '#project-tabs [role="tab"][aria-selected="true"]',
 projectTabStrip: '#project-tabs [role="tablist"]', statusBar: '.app-status', estimate: '#machining-estimate',
 workTitleRow: '.workspace-top > div', workDot: '.workspace-top .dot', workDescription: '.workspace-top .muted',
 main: 'main', tree: '.project-tree', treeScroll: '.tree-scroll', treeFooter: '.tree-footer',
 article: 'main article', worktop: '.workspace-top', worktitle: '#viewtitle', machineLabel: '.workspace-top .machine',
 workProcessor: '#view-post-processor', workUnits: '#view-units', viewTools: '.view-tools', pick: '#pick-zero',
 iso: '#iso', top: '#topview', side: '#sideview', fit: '#fit', legend: '.legend', mouseHint: '.mouse-hint',
 qualityLabel: 'label:has(> #sim-quality)', materialLabel: 'label:has(> #sim-material)',
 lightingLabel: 'label:has(> #sim-lighting)', regionLabel: 'label:has(> #sim-region)',
 root: '.tree-root > summary', projectName: '#tree-project-name', units: '.project-unit-row',
 configuration: '.configuration-heading', configRow: '.configuration-row[data-active="true"]',
 processor: '#tree-post-processor', models: '#tree-models-heading', model: '.asm-tree [data-instance="i1"]',
 setup: '#tree-setup', origin: '#tree-origin', fixtures: '#tree-fixtures', operations: '#operations-folder > summary',
 program: '#program-list', draft: '.draft-row', autosave: '#project-autosave-status',
 project: '.touch-project', restore: '.touch-restore', fold: '.touch-fold', close: '#close-inspector',
 viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', heading: '.inspector-heading',
 title: '#inspector-title', tabs: '.inspector-tabs', tab: '#tab-simulation', scroll: '.inspector-content',
 panel: '#panel-simulation', simulation: '.simulation-panel', paths: '#sim-show-paths',
 pathsLabel: 'label:has(> #sim-show-paths)', state: '#sim-state', scope: '#sim-scope', view: '#sim-view',
 machine: '#sim-machine', machineInfo: '#sim-machine-info', machineRun: '#sim-machine-run',
 machineResult: '#sim-machine-result', machineGo: '#sim-machine-go', warning: '#sim-safety',
 alert: '.sim-alert-message', alertTitle: '#sim-alert-title', alertHit: '#sim-alert-hit',
 alertMissing: '#sim-alert-missing', alertScope: '#sim-alert-scope', transparent: '#sim-transparent',
 transparentLabel: 'label:has(> #sim-transparent)', contact: '#sim-contact', dovetail: '#sim-dovetail',
 surface: '.sim-inspection-heading', material: '#sim-material', regionWrap: '#sim-region-field',
 region: '#sim-region', regionHint: '#sim-region-hint', quality: '#sim-quality',
 inspect: '#sim-inspect', detail: '#sim-detail', lightingDetails: 'details.sim-lighting',
 lighting: 'details.sim-lighting > summary', lightingSelect: '#sim-lighting', angle: '#sim-light-angle',
 angleText: 'label[for="sim-light-angle"]', contrast: '#sim-contrast', contrastText: 'label[for="sim-contrast"]',
 tool: '#sim-show-tool', toolLabel: 'label:has(> #sim-show-tool)', lightingHint: '.sim-lighting .hint',
 simulateSelected: '#simulate-program', end: '#sim-end', note: '#sim-note',
 timeline: '#sim-timeline', progress: '#sim-progress', play: '#sim-play', speed: '#sim-speed',
 holderCaption: '#sim-alert-option', qualityField: '#sim-quality-field', viewLabel: 'label:has(> #sim-view)',
 controls: '.simulation-panel .sim-controls', simHeading: '.sim-heading', tapNote: '#tap-sim-note', status: '#status',
 timelineHandle: '#sim-timeline-handle', timelineReset: '#sim-timeline-reset', reset: '#sim-reset',
 time: '#sim-time', position: '#sim-position', volume: '#sim-volume', percent: '#sim-percent',
 cube: '.view-cube', home: '.view-cube .cube-home', limits: '#showlimits', globalPaths: '#showpath'
};
const fontKeys = ['treeTitle', 'treeUnits', 'root', 'projectName', 'units', 'unitLabel', 'unit', 'configurationHeading',
 'configurationImport', 'configurationNew', 'configLabel', 'configMark', 'configOffset', 'configCount', 'configMore',
 'processorLabel', 'processor', 'models', 'model', 'addModel', 'setup', 'origin', 'fixtures', 'operations', 'count',
 'draftOpen', 'draftTitle', 'draftText', 'draftMore', 'autosave', 'worktitle', 'workDescription', 'machineLabel',
 'status', 'estimate', 'activeTab'];

function observe({selectors, fontKeys}) {
 const node = key => document.querySelector(selectors[key]);
 const by = id => document.getElementById(id);
 const current = sim;
 const original = current.stock;
 const originalMonitor = current.safety;
 let previous = current;
 const parameters = current.currentParameters;
 const job = result;
 const part = model;
 const assemblyBefore = assembly;
 const events = [];
 const observed = ['root', 'config', 'models', 'operations', 'unit', 'treeScroll',
  'paths', 'view', 'lighting', 'tool', 'transparent', 'inspect', 'end', 'quality', 'progress',
  'play', 'speed', 'region', 'scroll'];
 const hit = e => e && [e.component, e.obstacle, e.collision, e.fraction, e.gap];
 const clock = () => ({time: sim.time, target: simTarget, duration: sim.plan.duration, playing: simPlaying,
  raf: simFrame, last: simLast, paused: sim.safety.paused, acknowledged: !!sim.safety.checkpoint().acknowledged,
  active: simActive, panel: simulationPanelOpen});
 const kinds = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'focusin', 'focusout', 'keydown', 'keyup',
  'input', 'change', 'wheel', 'scroll'];
 function identity(el) {
  if (!el) return null;
  return el.id || [...(el.classList ?? [])].join('.') || el.localName;
 }
 function eventRecord(event, phase) {
  const control = observed.find(key => node(key)?.contains(event.target)) ?? null;
  events.push({type: event.type, phase, control, target: identity(event.target), trusted: event.isTrusted,
   shift: event.shiftKey ?? null, value: event.target?.value ?? null, checked: event.target?.checked ?? null,
   revision: projectRevision, clock: clock(), event: hit(sim.safety.event), scroll: node('scroll').scrollTop, stamp: event.timeStamp,
   pointer: event.pointerType ?? null, key: event.key ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null,
   treeTop: node('treeScroll').scrollTop, insideTree: node('treeScroll').contains(event.target),
   insideScroll: node('scroll').contains(event.target), focus: identity(document.activeElement), dock: document.body.dataset.dock});
 }
 const before = e => eventRecord(e, 'capture');
 const after = e => eventRecord(e, 'bubble');
 const bubbles = ['input', 'change', 'click'];
 for (const kind of kinds) document.addEventListener(kind, before, true);
 for (const kind of bubbles) window.addEventListener(kind, after);

 const rect = ({x, y, width, height}) => [x, y, width, height];
 const values = ['display', 'visibility', 'pointerEvents', 'position', 'overflowX', 'overflowY', 'boxSizing', 'fontFamily',
  'fontSize', 'fontWeight', 'lineHeight', 'whiteSpace', 'letterSpacing', 'writingMode', 'textOrientation', 'transform',
  'color', 'backgroundColor', 'padding', 'margin', 'border', 'borderRadius', 'outline', 'outlineOffset', 'boxShadow',
  'listStyleType', 'textOverflow', 'gap', 'opacity', 'accentColor', 'gridTemplateColumns', 'gridTemplateRows', 'flex'];
 const attributes = ['aria-label', 'aria-expanded', 'aria-pressed', 'aria-current', 'aria-controls',
  'aria-haspopup', 'aria-selected', 'aria-describedby', 'role', 'title', 'open', 'data-level',
  'data-active', 'data-stale', 'data-instance', 'data-kind'];
 const containers = ['rootDetails', 'configContent', 'configList', 'modelDetails', 'operationDetails', 'projectTabs',
  'main', 'article', 'tree', 'treeScroll', 'viewport', 'canvas', 'scroll', 'inspector', 'panel',
  'simulation', 'timeline', 'dovetail'];
 function measure(key) {
  const el = node(key);
  if (!el) return null;
  const box = rect(el.getBoundingClientRect());
  const [x, y, width, height] = box;
  const css = getComputedStyle(el);
  const visible = el.checkVisibility({visibilityProperty: true});
  const fractions = [.1, .5, .9];
  const hit = visible && width && height ? fractions.flatMap(v => fractions.map(u => {
   const target = document.elementFromPoint(x + width * u, y + height * v);
   return [el.contains(target), identity(target)];
  })) : null;
  const record = {
   box, visible, hidden: el.hidden, open: el.open ?? null, hovered: el.matches(':hover'), disabled: el.disabled ?? null,
   tabIndex: el.tabIndex,
   focus: el === document.activeElement, ring: el.matches(':focus-visible'), className: identity(el),
   title: el.title, label: el.getAttribute('aria-label'), min: el.min ?? null, max: el.max ?? null, step: el.step ?? null,
   checked: el.type === 'checkbox' ? el.checked : null, options: el.options ? [...el.options].map(option => ({
    value: option.value, text: option.textContent, selected: option.selected, disabled: option.disabled, hidden: option.hidden
   })) : null,
   client: [el.clientWidth, el.clientHeight], scroll: [el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight],
   center: width && height ? [x + width / 2, y + height / 2] : null,
   hit, attributes: Object.fromEntries(attributes.map(name => [name, el.getAttribute(name)])),
   css: Object.fromEntries(values.map(key => [key, css[key]]))
  };
  if (containers.includes(key) && !fontKeys.includes(key)) return record;
  const icon = el.querySelector('svg');
  const glyph = ['::before', '::marker', '::after'].map(name => {
   const style = getComputedStyle(el, name);
   return [name, style.content, style.color, style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight];
  });
  const text = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
   if (!n.textContent.trim()) continue;
   const range = document.createRange();
   range.selectNodeContents(n);
   text.push({value: n.textContent, rects: [...range.getClientRects()].map(rect)});
  }
  return {...record, text: el.textContent.trim(), textRuns: text, value: el.value ?? null, glyph,
   icon: icon && {svg: icon.outerHTML, box: rect(icon.getBoundingClientRect()),
    css: ['fill', 'stroke', 'stroke-width', 'color'].map(name => [name, getComputedStyle(icon).getPropertyValue(name)])}};
 }

 async function sample() {
  const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', value)),
   byte => byte.toString(16).padStart(2, '0')).join('');
  const monitor = sim.safety;
  const material = sim.stock;
  const prev = previous;
  previous = sim;
  const collision = monitor.event;
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) {
   if (triangle.length !== 9 || !triangle.every(Number.isFinite)) throw Error('Invalid mounted triangle');
   mesh.set(triangle, i * 9);
  }
  const encoded = value => new TextEncoder().encode(JSON.stringify(value));
  const renderStats = r => {
   const {draws, triangles, vertices, reason} = r.getStats();
   return {draws, triangles, vertices, reason};
  };
  const stockData = async values => ArrayBuffer.isView(values) && {
   type: values.constructor.name, length: values.length, bytes: values.byteLength, hash: await digest(values)
  };
  const heights = await stockData(material.heights);
  const grid = {size: [material.nx, material.ny], pitch: [material.dx, material.dy], origin: [material.x0, material.y0],
   boundsZ: [material.bottom, material.top], quality: material.quality, region: material.region?.id ?? '',
   revision: material.revision, removed: material.removed, heights};
  if (material.initialHeights) grid.initial = await stockData(material.initialHeights);
  const canvas = node('canvas');
  const active = document.activeElement;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const choice = k => ({choice: node(k).value, text: node(k).selectedOptions[0].textContent,
   options: [...node(k).options].map(o => [o.value, o.textContent, o.disabled, o.hidden])});
  const nodes = Object.fromEntries(Object.keys(selectors).map(key => [key, measure(key)]));
  return {
   dialogs: [...document.querySelectorAll('dialog[open], [role="dialog"]')]
    .filter(el => el.checkVisibility({visibilityProperty: true})).map(identity),
   output: ['output-unit', 'output-unit-note', 'post-processor-modes'].flatMap(id => {
    const el = by(id);
    if (!el || !el.checkVisibility({visibilityProperty: true})) return [];
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height || !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))) return [];
    return [{id, value: el.value ?? null, text: el.textContent, box: rect(box)}];
   }),
   disclosure: [node('rootDetails').open, !node('configContent').hidden, node('modelDetails').open, node('operationDetails').open],
   dock: document.body.dataset.dock ?? null, screen: [innerWidth, innerHeight, devicePixelRatio], canvas: nodes.canvas.box,
   mesh: {triangles: mesh.length / 9, hash: await digest(mesh), bytes: mesh.byteLength, size: model.size,
    instances: model.assemblyParts?.map(({id, start, count, min, max}) => ({id, start, count, min, max})) ?? []},
   motion: await digest(encoded(sim.result.paths)), grid, appearance: stockAppearance(),
   rendered: {model: renderStats(modelRenderer), stock: renderStats(stockRenderer)},
   frame: [canvas.width, canvas.height, await digest(pixels.data)],
   clock: clock(), recent: hit(monitor.recent), kind: sim.kind,
   quality: choice('quality'), view: choice('view'),
   status: {kind: node('status').dataset.kind, text: node('status').dataset.sourceText ?? node('status').textContent},
   lightingOpen: node('lightingDetails').open,
   visibility: {paths: node('paths').checked, tool: node('tool').checked, limits: node('limits').checked,
    general: node('globalPaths').checked, transparent: node('transparent').checked,
    transparencyDisabled: node('transparent').disabled},
   nodes, focus: {target: identity(active), control: observed.find(key => node(key) === active) ?? null,
    ring: active.matches(':focus-visible')},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame, buffer: [canvas.width, canvas.height],
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])],
    basis: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => faceProjection(p)),
    samples: [sim.position, [0, 0, 0], [72, 0, 0], [0, 72, 0], [72, 72, 0], [36, 36, material.bottom]].map(p => faceProjection(p))},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [node('warning').dataset.level, ...['sim-alert-title', 'sim-alert-hit', 'sim-alert-missing',
     'sim-alert-scope', 'sim-state', 'sim-contact'].map(id => by(id).textContent)],
    panel: camWorkspace.getViewState(), savedView: simulationViewBefore},
   stock: [material.revision, material.removed, material.quality, material.region?.id ?? '', heights.hash],
   previous: [sim === prev, sim.stock === prev.stock, sim.safety === prev.safety],
   identity: [sim === current, sim.stock === original, sim.safety === originalMonitor, sim.currentParameters === parameters,
    result === job, model === part, assembly === assemblyBefore],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty], offset: activeWorkOffset(), selection: assembly.selectedId,
    paths: await digest(encoded(job.paths))},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const kind of kinds) document.removeEventListener(kind, before, true);
  for (const kind of bubbles) window.removeEventListener(kind, after);
 }};
}

async function fonts(session) {
 const {root} = await session.send('DOM.getDocument');
 const result = {};
 for (const key of fontKeys) {
  const {nodeId} = await session.send('DOM.querySelector', {nodeId: root.nodeId, selector: selectors[key]});
  result[key] = nodeId ? (await session.send('CSS.getPlatformFontsForNode', {nodeId})).fonts : null;
 }
 return result;
}

const priorName = 'region-classic-inspector';
const priorHash = '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca';
const crop = [0, 153, 1440, 718];

function reference(dir, hash) {
 const raw = fs.readFileSync(join(dir, '..', '..', priorName, 'reference', 'report.json'));
 assert.equal(hash(raw), priorHash);
 const report = JSON.parse(raw);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(report.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(report.script, script(priorName));
 assert.equal(report.producer, script('assembly-reference'));
 const run = report.runs.find(r => r.op === 'parallel' && r.mode === 'classic');
 assert.ok(run?.passed && !run.errors.length && !run.hasTouch);
 assert.equal(run.states[0].state, 'stop');
 return run;
}

function setup() {
 const {operation, tool, diameter, step, marginX, marginY, resolution} = result.p;
 const monitor = sim.safety;
 const mount = monitor.tool(sim.currentParameters);
 const motion = [];
 for (const s of simulationMotionSegments(sim.result, sim.timingProfile)) {
  const {kind, a, b, start, end, motion: profile, arc} = s;
  motion.push({kind, a, b, start, end, profile, arc: !!arc});
  if (motion.length === 3) break;
 }
 return {operation, tool, diameter, step, marginX, marginY, resolution, size: result.modelSize,
  offset: activeWorkOffset(), duration: sim.plan.duration, initial: sim.plan.start.slice(), motion,
  components: mount.components.map(({name, low, high, radius}) => ({name, low, high, radius})),
  margin: monitor.margin, missing: mount.missing, fixtures: fixtureManager?.getFixtures()?.length ?? 0,
  instances: [...document.getElementById('sim-region').options].map(o => o.value)};
}

function verify(row, source) {
 const {state, nodes, clock} = row;
 assert.ok(clock.paused && !clock.acknowledged && !clock.playing && !clock.raf && row.identity.every(Boolean), state);
 const fixed = ['screen', 'canvas', 'mesh', 'motion', 'grid', 'stock', 'camera', 'sim', 'clock', 'project', 'quality',
  'view', 'visibility', 'appearance', 'status', 'kind', 'previous', 'identity', 'lightingOpen'];
 for (const key of fixed) {
  // Compare the serialized form, including the grid origin whose -0 serializes as 0.
  assert.deepEqual(JSON.parse(JSON.stringify(row[key])), source[key], state + ' ' + key);
 }
 for (const key of ['main', 'tree', 'treeScroll', 'treeFooter', 'autosave', 'worktop', 'status', 'viewport', 'canvas',
  'timeline', 'progress', 'play', 'contact', 'warning', 'inspector', 'scroll']) {
  assert.deepEqual(nodes[key].box, source.nodes[key].box, state + ' ' + key);
 }
 assert.deepEqual(nodes.scroll.scroll, source.nodes.scroll.scroll);
 assert.equal(nodes.unit.value, 'mm');
 assert.equal(nodes.treeScroll.scroll[1], 0);
 assert.equal(nodes.treeScroll.scroll[3], nodes.treeScroll.client[1]);
 assert.ok(nodes.tree.visible && nodes.inspector.visible && nodes.timeline.visible && nodes.contact.visible);
 assert.ok(row.events.every(e => !['input', 'change'].includes(e.type) || state === 'stop'));
}

// Separate, reversible observation after the disclosure tape. Only use keyboard arrows on
// the project-unit selector. No postprocessor, export, file action or dialog activation.
async function units({page, watch, session, record, hash, dir, probe}) {
 const source = record.states.at(-1);
 const extra = {from: source.state, reference: record.reference, mode: record.mode, tape: [], states: []};
 const actions = [
  ['unit-root-close', 'root', null, 'root', 'mm'],
  ['unit-root-open', 'root', 'Enter', 'root', 'mm'],
  ['unit-ready', 'root', 'Tab', 'unit', 'mm'],
  ['unit-in', 'unit', 'ArrowDown', 'unit', 'in'],
  ['unit-mm', 'unit', 'ArrowUp', 'unit', 'mm']
 ];
 for (const [state, control, key, focus, unit] of actions) {
  const prev = extra.states.at(-1) ?? source;
  const target = prev.nodes[control];
  assert.deepEqual(prev.dialogs, []);
  assert.ok(target.visible && !target.disabled && target.hit[4][0]);
  const center = target.center;
  extra.tape.push({state, type: key ? 'key' : 'click', control, selector: selectors[control], center, ...(key && {key})});
  if (key) {
   assert.equal(prev.focus.control, control);
   await page.keyboard.press(key);
  } else await page.mouse.click(...center);
  await page.evaluate(async () => {
   await document.fonts.ready;
   await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const row = {state, ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
  const n = row.nodes;
  console.log(state, row.focus.control, n.unit.value, n.treeUnits.text, n.workUnits.text, row.project.revision,
   row.project.edits, row.dialogs, n.position.text, n.volume.text);
  assert.deepEqual(row.dialogs, []);
  assert.equal(row.focus.control, focus);
  assert.equal(n.unit.value, unit);
  assert.equal(n.treeUnits.text, unit);
  assert.equal(n.workUnits.text, unit.toUpperCase());
  assert.ok(row.identity.every(Boolean));
  assert.ok(row.events.some(e => e.trusted && e.control === control &&
   (key ? e.type === 'keydown' && e.key === key : e.type === 'click' && e.pointer === 'mouse')));
  if (control === 'unit') {
   assert.ok(row.events.some(e => e.trusted && e.type === 'change' && e.control === 'unit' && e.value === unit));
  }
  for (const k of ['mesh', 'motion', 'grid', 'stock', 'camera', 'clock']) assert.deepEqual(row[k], source[k], state + ' ' + k);
  for (const k of ['cursor', 'collision', 'paused', 'acknowledged']) assert.deepEqual(row.sim[k], source.sim[k], state + ' ' + k);
  assert.equal(row.project.paths, source.project.paths);
  if (!probe) {
   const png = await page.screenshot();
   const file = 'classic-' + state + '.png';
   fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
   row.shot = {file, hash: hash(png)};
  }
  extra.states.push(row);
 }
 if (!probe) {
  const bytes = Buffer.from(JSON.stringify(extra, null, 2) + '\n');
  const file = 'units.json';
  fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
  record.units = {file, hash: hash(bytes)};
 }
}

require('./assembly-reference.cjs')({
 name: 'region-classic-tree', file: __filename, ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (hasTouch) {
   record.tree = {applicable: false, reason: 'classic workspace, mouse and keyboard only'};
   return;
  }
  assert.equal(endianness(), 'LE');
  const prior = reference(dir, hash);
  const source = prior.states[0];
  const layout = {rect: source.canvas};
  record.reference = {report: priorHash, state: source.state};
  record.crop = crop;
  record.setup = await page.evaluate(setup);
  assert.deepEqual(record.setup, prior.setup);
  record.tape = [];
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  const watch = await page.evaluateHandle(observe, {selectors, fontKeys});
  const session = await page.context().newCDPSession(page);
  const current = () => record.states.at(-1);
  try {
   await session.send('DOM.enable');
   await session.send('CSS.enable');
   await by('#sim-speed').press('Home');
   await region.scrollIntoViewIfNeeded();
   const [x, y, width, height] = layout.rect;
   const park = [x + width / 2, y + height / 2];
   await page.mouse.move(...park);
   record.preparation = {speed: 'Home', scrollIntoView: selectors.region, park, progress: 'End'};
   await progress.press('End');

   assert.deepEqual(record.preparation, prior.preparation);
   await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame && simTarget === sim.time, null, {timeout: 45000});
   const expected = [true, true, true, true];
   async function capture(state, focus, ring) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, profile: 'stop', ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
    console.log(state, row.disclosure.map(Number).join(''), row.focus, row.project.revision, row.nodes.treeScroll.scroll);
    verify(row, source);
    assert.deepEqual(row.disclosure, expected, state);
    assert.equal(row.focus.control, focus, state);
    if (ring !== undefined) assert.equal(row.focus.ring, ring, state);
    if (!probe) {
     const png = await page.screenshot();
     const file = mode + '-' + state + '.png';
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
     const [x, y, width, height] = crop;
     const workspace = await page.screenshot({clip: {x, y, width, height}});
     const area = mode + '-' + state + '-workspace.png';
     fs.writeFileSync(join(dir, area), workspace, {flag: 'wx'});
     row.workspace = {file: area, hash: hash(workspace)};
    }
    record.states.push(row);
    return row;
   }
   const stop = await capture('stop', 'progress');
   assert.ok(stop.events.some(e => e.type === 'keydown' && e.key === 'End' && e.target === 'sim-progress' && e.trusted));
   assert.equal(stop.nodes.draftOpen.text, 'Paralelo 3DRascunho · T2');
   assert.equal(stop.nodes.count.text, '0');
   assert.equal(stop.nodes.draftDiscard.visible, false);
   const sections = ['root', 'config', 'models', 'operations'];
   async function step(state, control, key, focus = control) {
    const before = current();
    const target = before.nodes[control];
    assert.ok(target.visible && !target.disabled && target.hit?.[4]?.[0], state + ' target');
    const center = target.center;
    const type = key ? 'key' : 'click';
    record.tape.push({state, control, selector: selectors[control], type, center, ...(key && {key})});
    const toggle = !key || ['Enter', 'Space'].includes(key);
    if (toggle) {
     const index = sections.indexOf(control);
     assert.ok(index >= 0, 'Only toggle the four tree disclosures');
     expected[index] = !expected[index];
    }
    if (key) {
     assert.equal(before.focus.control, control, state);
     await page.keyboard.press(key);
    } else await page.mouse.click(...center);
    const row = await capture(state, focus, !!key);
    const events = row.events.filter(e => e.trusted && e.phase === 'capture');
    const clicks = events.filter(e => e.type === 'click');
    assert.equal(clicks.length, Number(toggle), state);
    if (toggle) assert.equal(clicks[0].control, control, state);
    if (key) {
     const domKey = {'Shift+Tab': 'Tab', Space: ' '}[key] ?? key;
     assert.ok(events.some(e => e.type === 'keydown' && e.key === domKey && e.control === control &&
      !!e.shift === (key === 'Shift+Tab')), state);
    } else {
     assert.equal(clicks[0].pointer, 'mouse');
     assert.ok(clicks[0].point.every((p, i) => Math.abs(p - center[i]) < 1), state);
    }
    return row;
   }

   const unitObservation = () => units({page, watch, session, record, hash, dir, probe});
   if (probe && process.argv.includes('--units-only')) return await unitObservation();
   await step('root-close', 'root');
   await step('root-open', 'root', 'Enter');
   await step('unit-focus', 'root', 'Tab', 'unit');
   await step('root-focus', 'unit', 'Shift+Tab', 'root');
   await step('models-close', 'models');
   await step('operations-close', 'operations');
   await step('config-close', 'config');
   await step('nested-close', 'root');
   await step('nested-open', 'root', 'Enter');
   await step('config-open', 'config');
   await step('config-reclose', 'config', 'Space');
   await step('config-reopen', 'config', 'Enter');
   await step('models-open', 'models');
   await step('models-reclose', 'models', 'Enter');
   await step('models-reopen', 'models', 'Space');
   await step('operations-open', 'operations');
   await step('operations-reclose', 'operations', 'Space');
   const restored = await step('operations-reopen', 'operations', 'Enter');
   assert.deepEqual(restored.disclosure, stop.disclosure);
   for (const key of sections) assert.deepEqual(restored.nodes[key].box, stop.nodes[key].box, key);
   assert.deepEqual(record.errors, []);
   await unitObservation();
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
   await session.detach();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
