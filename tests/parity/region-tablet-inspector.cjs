// Reference for the simulation inspector at the first automatic stop of a fixed assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const selectors = {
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
 limits: '#showlimits', globalPaths: '#showpath'
};
const fontKeys = ['restore', 'fold', 'close', 'title', 'tab', 'pathsLabel', 'state', 'scope', 'alertTitle', 'alertHit',
 'transparentLabel', 'surface', 'detail', 'lighting', 'angleText', 'contrastText', 'toolLabel', 'lightingHint', 'note'];

function observe({selectors, fontKeys}) {
 const node = key => document.querySelector(selectors[key]);
 const by = id => document.getElementById(id);
 const current = sim;
 const material = current.stock;
 const monitor = current.safety;
 const parameters = current.currentParameters;
 const job = result;
 const part = model;
 const assemblyBefore = assembly;
 const events = [];
 const observed = ['restore', 'fold', 'paths', 'lighting', 'tool', 'scroll'];
 const kinds = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'focusin', 'focusout', 'keydown', 'keyup', 'input', 'change', 'wheel'];
 function identity(el) {
  if (!el) return null;
  return el.id || [...(el.classList ?? [])].join('.') || el.localName;
 }
 function eventRecord(event) {
  const control = observed.find(key => node(key)?.contains(event.target)) ?? null;
  events.push({type: event.type, control, target: identity(event.target), trusted: event.isTrusted,
   pointer: event.pointerType ?? null, key: event.key ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null,
   insideScroll: node('scroll').contains(event.target), focus: identity(document.activeElement), dock: document.body.dataset.dock});
 }
 for (const kind of kinds) document.addEventListener(kind, eventRecord, true);

 const rect = ({x, y, width, height}) => [x, y, width, height];
 const values = ['display', 'visibility', 'pointerEvents', 'position', 'overflowX', 'overflowY', 'boxSizing', 'fontFamily',
  'fontSize', 'fontWeight', 'lineHeight', 'whiteSpace', 'letterSpacing', 'writingMode', 'textOrientation', 'transform',
  'color', 'backgroundColor', 'padding', 'margin', 'border', 'borderRadius', 'outline', 'outlineOffset', 'boxShadow',
  'listStyleType', 'textOverflow'];
 const attributes = ['aria-label', 'aria-expanded', 'aria-pressed', 'aria-current', 'aria-controls',
  'aria-haspopup', 'aria-selected', 'aria-describedby', 'role', 'title', 'open', 'data-level'];
 const containers = ['viewport', 'canvas', 'scroll', 'inspector', 'panel', 'simulation', 'timeline', 'dovetail'];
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
   box, visible, hidden: el.hidden, disabled: el.disabled ?? null, tabIndex: el.tabIndex,
   focus: el === document.activeElement, ring: el.matches(':focus-visible'), className: identity(el),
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
  const collision = monitor.event;
  const canvas = node('canvas');
  const active = document.activeElement;
  const nodes = Object.fromEntries(Object.keys(selectors).map(key => [key, measure(key)]));
  return {
   dock: document.body.dataset.dock ?? null, screen: [innerWidth, innerHeight, devicePixelRatio], canvas: nodes.canvas.box,
   lightingOpen: node('lightingDetails').open,
   visibility: {paths: node('paths').checked, tool: node('tool').checked, limits: node('limits').checked,
    general: node('globalPaths').checked, transparent: node('transparent').checked,
    transparencyDisabled: node('transparent').disabled},
   nodes, focus: {target: identity(active), control: observed.find(key => node(key) === active) ?? null,
    ring: active.matches(':focus-visible')},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame, buffer: [canvas.width, canvas.height],
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [node('warning').dataset.level, ...['sim-alert-title', 'sim-alert-hit', 'sim-alert-missing',
     'sim-alert-scope', 'sim-state', 'sim-contact'].map(id => by(id).textContent)],
    panel: camWorkspace.getViewState(), savedView: simulationViewBefore},
   stock: [material.revision, material.removed, material.quality, material.region?.id ?? '', await digest(material.heights)],
   identity: [sim === current, sim.stock === material, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part, assembly === assemblyBefore],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty], offset: activeWorkOffset(), selection: assembly.selectedId,
    paths: await digest(new TextEncoder().encode(JSON.stringify(job.paths)))},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const kind of kinds) document.removeEventListener(kind, eventRecord, true);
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

require('./assembly-reference.cjs')({
 name: 'region-tablet-inspector',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.inspector = {applicable: false, reason: 'tablet inspector and drawer flow'};
   return;
  }
  const priorPath = join(dir, '..', '..', 'region-tablet-dock', 'reference', 'report.json');
  const prior = fs.readFileSync(priorPath);
  assert.equal(hash(prior), 'd30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b');
  const reference = JSON.parse(prior);
  const matched = reference.runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(matched?.passed && !matched.errors.length);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, {selectors, fontKeys});
  const session = await page.context().newCDPSession(page);
  try {
   await session.send('DOM.enable');
   await session.send('CSS.enable');

   async function capture(state, expectations, screenshot = false) {
    await page.waitForFunction(({dock, light, paths, tool, scroll}) => {
     const rect = document.getElementById('view').getBoundingClientRect();
     const content = document.querySelector('.inspector-content');
     return document.body.dataset.dock === dock && document.querySelector('details.sim-lighting').open === light &&
      document.getElementById('sim-show-paths').checked === paths && document.getElementById('sim-show-tool').checked === tool &&
      cameraFrame?.width === rect.width && cameraFrame?.height === rect.height &&
      (scroll === undefined || content.scrollTop === (scroll === 'bottom' ? content.scrollHeight - content.clientHeight : scroll));
    }, expectations);
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
    if (screenshot && !probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.nodes.scroll.scroll[1], row.focus.target,
     row.lightingOpen, row.visibility.paths, row.visibility.tool, row.project.revision);
    return row;
   }

   const initial = {dock: 'edit', light: false, paths: false, tool: true};
   const base = await capture('stop', initial, true);
   const stop = matched.states[0];
   assert.deepEqual([base.canvas, base.camera.frame, base.sim.clock, base.stock.at(-1), base.project.paths],
    [stop.nodes.canvas.box, stop.camera, stop.clock, stop.stock.at(-1), stop.project.paths]);
   assert.ok(base.sim.paused && !base.sim.acknowledged && base.sim.collision?.[2] && base.identity.every(Boolean));
   assert.equal(base.nodes.tab.attributes['aria-selected'], 'true');
   assert.equal(base.nodes.tab.text, 'Simulação');
   assert.ok(base.nodes.progress.visible && base.nodes.contact.visible);

   record.reference = {report: hash(prior), state: 'stop'};
   record.tape = [];
   let revisionDelta = 0;
   function stable(row) {
    for (const key of ['sim', 'stock', 'identity']) assert.deepEqual(row[key], base[key], row.state + ' ' + key);
    assert.deepEqual(row.camera.view, base.camera.view, row.state + ' camera');
    assert.deepEqual(row.project, {...base.project, revision: base.project.revision + revisionDelta}, row.state + ' project');
    for (const key of ['limits', 'general', 'transparent']) assert.equal(row.visibility[key], base.visibility[key]);
    assert.ok(row.nodes.timeline.visible && row.nodes.contact.visible);
   }

   async function step(state, type, control, expectations, options = {}) {
    const {key, delta, screenshot = false} = options;
    const before = record.states.at(-1);
    const start = before.nodes[control];
    assert.ok(start.visible && start.hit[4][0], state + ' target');
    const center = start.center;
    record.tape.push({state, control, selector: selectors[control], center, type, ...(key && {key}), ...(delta && {delta})});
    if (type === 'tap') await page.touchscreen.tap(...center);
    else if (type === 'key') {
     assert.equal(before.focus.control, control);
     await page.keyboard.press(key);
    } else {
     await page.mouse.move(...center);
     await page.mouse.wheel(...delta);
    }
    const row = await capture(state, expectations, screenshot);
    if (['paths', 'tool'].includes(control)) {
     const inputs = row.events.filter(e => e.type === 'input' && e.trusted && e.control === control);
     assert.equal(inputs.length, 1);
     revisionDelta++;
    }
    stable(row);
    if (type === 'wheel') {
     assert.ok(row.events.some(e => e.type === 'wheel' && e.trusted && e.insideScroll &&
      e.delta?.[0] === delta[0] && e.delta?.[1] === delta[1]), JSON.stringify({state, events: row.events}));
    } else {
     const click = row.events.find(e => e.type === 'click' && e.trusted && e.control === control);
     assert.ok(click, state);
     if (type === 'key') {
      assert.ok(row.events.some(e => e.type === 'keydown' && e.trusted && e.control === control));
      assert.equal(row.focus.control, control);
     } else {
      assert.ok(click.point.every((point, i) => Math.abs(point - center[i]) <= 1));
     }
    }
    return row;
   }

   if (base.nodes.scroll.scroll[1] > 0) {
    await step('scroll-top', 'wheel', 'scroll', {...initial, scroll: 0}, {delta: [0, -3000]});
   }
   await step('paths-on', 'tap', 'paths', {...initial, paths: true}, {screenshot: true});
   await step('paths-off', 'key', 'paths', initial, {key: 'Space'});
   await step('scroll-lighting', 'wheel', 'scroll', {...initial, scroll: 'bottom'}, {delta: [0, 3000]});
   const lighting = {...initial, light: true};
   await step('lighting-open', 'tap', 'lighting', lighting);
   const beforeTool = record.states.at(-1);
   if (!beforeTool.nodes.tool.hit?.[4]?.[0]) {
    await step('scroll-tool', 'wheel', 'scroll', {...lighting, scroll: 'bottom'}, {delta: [0, 3000], screenshot: true});
   }
   const hidden = await step('tool-off', 'tap', 'tool', {...lighting, tool: false}, {screenshot: true});
   assert.ok(hidden.visibility.transparencyDisabled);
   const visible = await step('tool-on', 'key', 'tool', lighting, {key: 'Space'});
   assert.equal(visible.visibility.transparencyDisabled, base.visibility.transparencyDisabled);
   await step('folded', 'tap', 'fold', {...lighting, dock: ''}, {screenshot: true});
   const restored = await step('returned', 'tap', 'restore', lighting, {screenshot: true});
   record.returnScroll = [visible.nodes.scroll.scroll[1], restored.nodes.scroll.scroll[1]];
   assert.deepEqual(restored.nodes.inspector.box, base.nodes.inspector.box);
   assert.equal(restored.nodes.scroll.scroll[1], visible.nodes.scroll.scroll[1]);
   assert.deepEqual(restored.visibility, base.visibility);
   await step('lighting-closed', 'tap', 'lighting', initial);
   // The project is synthetic. Store the complete live geometry without rounding or reformatting.
   const paths = await page.evaluate(() => sim.result.paths);
   assert.ok(Array.isArray(paths) && paths.length > 0 && paths.every(Array.isArray));
   const bytes = Buffer.from(JSON.stringify(paths));
   const file = mode + '-paths.json';
   const digest = hash(bytes);
   record.paths = {file, hash: digest, jobHash: base.project.paths, equalsJob: digest === base.project.paths,
    chains: paths.length, points: paths.reduce((total, row) => total + row.length, 0), bytes: bytes.length};
   if (!probe) fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
   console.log(mode, 'paths', record.paths);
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
