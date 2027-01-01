// @ts-check
// Classic layout, real mouse and keyboard at the first automatic stop of a fixed assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const {endianness} = require('node:os');
const selectors = {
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
const fontKeys = ['restore', 'fold', 'close', 'title', 'tab', 'pathsLabel', 'state', 'scope', 'alertTitle', 'alertHit',
 'transparentLabel', 'surface', 'detail', 'lighting', 'angleText', 'contrastText', 'toolLabel', 'lightingHint', 'note',
 'worktitle', 'machineLabel', 'holderCaption', 'viewLabel', 'inspect', 'end', 'simulateSelected', 'alertScope', 'contact'];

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
 const observed = ['paths', 'view', 'lighting', 'tool', 'transparent', 'inspect', 'end', 'quality', 'progress',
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
  'aria-haspopup', 'aria-selected', 'aria-describedby', 'role', 'title', 'open', 'data-level'];
 const containers = ['main', 'article', 'tree', 'treeScroll', 'viewport', 'canvas', 'scroll', 'inspector', 'panel',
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
   return [name, style.content, style.color, style.fontFamily, style.fontSize];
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

const references = {
 'region-stop': '781e0ea66f703d6613be24a3d7c4204e708c8f0376efc5eb9f15c2d71f0e5002',
 'region-live': '75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c',
 'region-tablet-view': '14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760',
 'region-tablet-end': '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e'
};
function reference(name, dir, hash) {
 const content = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 assert.equal(hash(content), references[name]);
 const prior = JSON.parse(content);
 const script = file => hash(fs.readFileSync(join(__dirname, file + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(prior.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(prior.producer, script('assembly-reference'));
 assert.equal(prior.script, script(name));
 const mode = name.startsWith('region-tablet') ? 'landscape' : 'classic';
 const run = prior.runs.find(r => r.mode === mode && r.op === 'parallel');
 assert.ok(run.passed && !run.errors.length);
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

// Validate the physics and input bytes against the sealed tablet, separately from geometry in screen space.
function verify(row, source, geometry, layout) {
 const {state, clock, sim, mesh, nodes, grid} = row;
 assert.deepEqual(row.canvas, layout.rect, state);
 assert.deepEqual(row.screen, [1440, 900, 1]);
 assert.ok(nodes.tree.visible && nodes.inspector.visible && nodes.timeline.visible && nodes.contact.visible, state);
 assert.ok(row.identity.slice(4).every(Boolean), state);
 assert.equal(row.motion, source.project.paths, state);
 assert.equal(row.project.paths, source.project.paths, state);
 assert.equal(row.project.offset, source.project.offset, state);
 assert.deepEqual([mesh.hash, mesh.bytes, mesh.triangles, mesh.instances, mesh.size],
  [geometry.mesh.hash, geometry.mesh.bytes, geometry.triangles, geometry.instances, geometry.size], state);
 // The near update retained its own rAF timestamp. All other clock values must match exactly.
 const {last, ...time} = clock;
 const {last: priorStamp, ...priorTime} = source.clock;
 assert.deepEqual(time, priorTime, state);
 assert.ok(clock.paused ? last === 0 && priorStamp === 0 : last > 0 && priorStamp > 0);
 assert.deepEqual(sim.cursor, [source.index, source.position], state);
 assert.deepEqual(sim.collision, source.hit, state);
 assert.equal(sim.warning[0], source.alert.level);
 assert.equal(row.kind, source.kind);
 assert.deepEqual(row.quality, source.quality);
 for (const key of ['size', 'pitch', 'origin', 'boundsZ', 'quality', 'region', 'revision', 'removed']) {
  // The stored JSON reports serialize the grid's -0 origin as 0.
  const observed = key === 'origin' ? grid.origin.map(value => Object.is(value, -0) ? 0 : value) : grid[key];
  assert.deepEqual(observed, source.stock[key], state + ' ' + key);
 }
 for (const key of ['heights', 'initial']) {
  const {file, ...data} = source.stock[key];
  assert.deepEqual(grid[key], data, state + ' ' + key);
 }
 assert.ok(!row.events.some(e => e.type === 'click' && ['sim-play', 'simulate-program'].includes(e.target)));
}

require('./assembly-reference.cjs')({
 name: 'region-classic-inspector', file: __filename, ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (hasTouch) {
   record.inspector = {applicable: false, reason: 'classic inspector, mouse and keyboard only'};
   return;
  }
  assert.equal(endianness(), 'LE');
  const prior = reference('region-stop', dir, hash);
  const layout = reference('region-live', dir, hash).states[0];
  const {geometry} = reference('region-tablet-view', dir, hash);
  const profiles = reference('region-tablet-end', dir, hash).states;
  const detail = prior.states.find(s => s.state === 'detail');
  assert.deepEqual(detail.rect, layout.rect);
  record.references = references;
  record.setup = await page.evaluate(setup);
  assert.deepEqual(record.setup, prior.setup);
  record.tape = [];
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  const watch = await page.evaluateHandle(observe, {selectors, fontKeys});
  const session = await page.context().newCDPSession(page);
  const current = () => record.states.at(-1);
  let profile = 'stop';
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

   async function capture(state) {
    const source = profiles.find(s => s.state === profile);
    await page.waitForFunction(paused => !simPlaying && !simFrame && simTarget === sim.time &&
     sim.safety.paused === paused && !sim.safety.checkpoint().acknowledged, source.clock.paused, {timeout: 15000});
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
     if (sim.displayStock || sim.stock.undercut || sim.indexed || sim.cylindrical ||
      document.getElementById('assembly-mode').value !== 'fixed') throw Error('Unexpected stock or assembly');
    });
    const row = {state, profile, ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
    const {nodes: n, focus, project} = row;
    console.log(state, n.scroll.scroll, focus.target, project.revision, project.edits, row.view.choice,
     row.visibility.paths, row.visibility.tool, row.visibility.transparent);
    if (state === 'stop') {
     for (const key of ['main', 'tree', 'viewport', 'canvas', 'inspector', 'heading', 'tabs', 'scroll', 'warning', 'timeline']) {
      console.log(key, n[key].box);
     }
    }
    verify(row, source, geometry, layout);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    return row;
   }

   const stop = await capture('stop');
   assert.deepEqual([stop.camera.view, stop.camera.samples, stop.stock[4]], [detail.view, detail.samples, detail.heights]);
   assert.ok(stop.events.some(e => e.type === 'keydown' && e.key === 'End' && e.target === 'sim-progress' && e.trusted));
   assert.equal(stop.focus.target, 'sim-progress');
   assert.ok(stop.identity.every(Boolean) && !stop.lightingOpen && stop.visibility.tool && !stop.visibility.paths);

   async function step(state, control, type, action) {
    const prev = current();
    const target = prev.nodes[control];
    const center = target.center;
    const item = {state, control, selector: selectors[control], type, center};
    record.tape.push(item);
    if (['inspect-finish', 'return-detailed', 'near-end'].includes(state)) profile = state;
    if (type === 'wheel') {
     item.delta = [0, action];
     await page.mouse.move(...center);
     await page.mouse.wheel(...item.delta);
     await page.waitForFunction(down => {
      const el = document.querySelector('.inspector-content');
      return el.scrollTop === (down ? el.scrollHeight - el.clientHeight : 0);
     }, action > 0);
    } else if (type === 'click') {
     assert.ok(target.visible && !target.disabled && target.hit?.[4]?.[0], state + ' mouse target');
     await page.mouse.click(...center);
    } else {
     assert.equal(prev.focus.control, control, state);
     item.key = action;
     await page.keyboard.press(action);
    }
    const row = await capture(state);
    const events = row.events.filter(e => e.trusted && e.phase === 'capture');
    if (type === 'wheel') {
     assert.ok(events.some(e => e.type === 'wheel' && e.insideScroll && e.delta[1] === action), state);
    } else if (type === 'click') {
     const clicks = events.filter(e => e.type === 'click' && e.pointer === 'mouse' && e.control === control);
     assert.equal(clicks.length, 1, state);
     assert.ok(clicks[0].point.every((p, i) => Math.abs(p - center[i]) < 1), state);
    } else {
     const key = {'Shift+Tab': 'Tab', Space: ' '}[action] ?? action;
     assert.ok(events.some(e => e.type === 'keydown' && e.key === key && e.control === control &&
      !!e.shift === (action === 'Shift+Tab')), state);
    }
    const rebuild = ['inspect-finish', 'return-detailed'].includes(state);
    assert.deepEqual(row.previous, Array(3).fill(!rebuild), state);
    if (profile === 'stop') assert.deepEqual(row.camera.view, stop.camera.view);
    if (!rebuild && state !== 'near-end') assert.deepEqual(row.stock, prev.stock, state);
    return row;
   }
   const canClick = key => current().nodes[key].hit?.[4]?.[0];
   const click = (state, key) => step(state, key, 'click');
   const press = (state, control, key) => step(state, control, 'key', key);
   const wheel = (state, delta) => step(state, 'scroll', 'wheel', delta);
   if (stop.nodes.scroll.scroll[1]) await wheel('scroll-top', -3000);
   assert.ok((await click('paths-on', 'paths')).visibility.paths);
   const focused = await press('focus-view', 'paths', 'Tab');
   assert.ok(focused.focus.ring && focused.focus.control === 'view');
   const model = await press('model', 'view', 'ArrowDown');
   assert.equal(model.view.choice, 'model');
   assert.notEqual(model.frame[2], focused.frame[2]);
   const stock = await press('stock-return', 'view', 'ArrowUp');
   assert.equal(stock.view.choice, 'stock');
   assert.notEqual(model.frame[2], stock.frame[2]);
   await press('focus-paths', 'view', 'Shift+Tab');
   assert.ok(!(await press('paths-off', 'paths', 'Space')).visibility.paths);
   assert.ok((await click('holder-on', 'transparent')).visibility.transparent);
   assert.ok(!(await press('holder-off', 'transparent', 'Space')).visibility.transparent);
   if (!canClick('lighting')) await wheel('scroll-lighting', 3000);
   assert.ok((await click('lighting-open', 'lighting')).lightingOpen);
   if (!canClick('tool')) await wheel('scroll-tool', 3000);
   const hidden = await click('tool-off', 'tool');
   assert.ok(hidden.visibility.transparencyDisabled && !hidden.visibility.tool);
   const restored = await press('tool-on', 'tool', 'Space');
   assert.deepEqual(restored.visibility, stop.visibility);
   if (!canClick('lighting')) await wheel('scroll-close', -3000);
   assert.ok(!(await click('lighting-closed', 'lighting')).lightingOpen);
   if (!canClick('inspect')) await wheel('scroll-inspect', 3000);
   await click('inspect-finish', 'inspect');
   const quality = await press('quality-focus', 'inspect', 'Shift+Tab');
   assert.ok(quality.focus.ring && quality.focus.control === 'quality');
   const near = await press('return-detailed', 'quality', 'ArrowUp');
   assert.ok(!near.clock.paused && near.sim.collision[4] > 0);
   const scroll = current().nodes.scroll;
   if (scroll.scroll[1] + scroll.client[1] < scroll.scroll[3]) await wheel('near-bottom', 3000);
   const end = await click('near-end', 'end');
   const requested = end.events.find(e => e.phase === 'bubble' && e.type === 'click' && e.target === 'sim-end');
   assert.ok(requested.trusted && !requested.clock.acknowledged && requested.clock.target === end.clock.duration);
   assert.ok(end.clock.paused && end.clock.time > near.clock.time && end.clock.time < record.setup.motion[2].end);
   assert.deepEqual(record.errors, []);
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
