// @ts-check
// Observe the holder-visibility control on the first paused XYZ assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', project: '.touch-project', restore: '.touch-restore',
 fold: '.touch-fold', close: '#close-inspector', inspector: '.app-inspector', scroll: '.inspector-content',
 tab: '#tab-simulation', warning: '#sim-safety', contact: '#sim-contact', title: '#sim-alert-title',
 hit: '#sim-alert-hit', missing: '#sim-alert-missing', scope: '#sim-alert-scope',
 holder: '#sim-transparent', holderLabel: 'label:has(> #sim-transparent)', holderCaption: '#sim-alert-option',
 paths: '#sim-show-paths', pathsLabel: 'label:has(> #sim-show-paths)', lighting: '.sim-lighting > summary',
 tool: '#sim-show-tool', toolLabel: 'label:has(> #sim-show-tool)', region: '#sim-region', quality: '#sim-quality',
 timeline: '#sim-timeline', time: '#sim-time', progress: '#sim-progress', play: '#sim-play'
};
const controls = ['holder', 'holderLabel', 'paths', 'lighting', 'tool', 'fold', 'restore', 'scroll'];
const fontKeys = ['holderCaption', 'holderLabel', 'title', 'hit', 'scope', 'contact'];

function observe({nodes, controls}) {
 const at = key => document.querySelector(nodes[key]);
 const owner = sim;
 const stock = sim.stock;
 const monitor = sim.safety;
 const job = result;
 const part = model;
 const mount = sim.currentParameters;
 const assemblyModel = assembly;
 const outline = stock.heights;
 const identify = el => el?.id || [...(el?.classList ?? [])].join('.') || el?.localName || null;
 const events = [];
 const types = ['pointerdown', 'pointerup', 'click', 'focusin', 'focusout', 'input', 'change', 'keydown', 'keyup', 'wheel'];
 function on(event) {
  events.push({type: event.type, target: identify(event.target),
   control: controls.find(key => at(key)?.contains(event.target)) ?? null, insideScroll: at('scroll').contains(event.target),
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null, pointer: event.pointerType ?? null,
   key: event.key ?? null, trusted: event.isTrusted,
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null});
 }
 for (const type of types) document.addEventListener(type, on, true);

 function node(key) {
  const el = at(key);
  if (!el) return null;
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const hit = visible && center ? [.1, .5, .9].flatMap(v => [.1, .5, .9].map(u => {
   const target = document.elementFromPoint(x + width * u, y + height * v);
   return [el.contains(target), identify(target)];
  })) : null;
  const css = getComputedStyle(el);
  const keys = ['display', 'visibility', 'pointerEvents', 'color', 'backgroundColor', 'border', 'borderRadius',
   'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'padding', 'outline', 'outlineOffset', 'accentColor'];
  return {box: [x, y, width, height], center, hit, visible, hidden: el.hidden,
   checked: el.checked ?? null, disabled: el.disabled ?? null, text: el.textContent.trim(), value: el.value ?? null,
   label: el.getAttribute('aria-label'), title: el.title, expanded: el.getAttribute('aria-expanded'),
   focused: el === document.activeElement, ring: el.matches(':focus-visible'),
   scroll: [el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight], client: [el.clientWidth, el.clientHeight],
   css: Object.fromEntries(keys.map(key => [key, css[key]]))};
 }

 async function sample() {
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
   value => value.toString(16).padStart(2, '0')).join('');
  const motion = await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)));
  const collision = monitor.event;
  const active = document.activeElement;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock,
   lightingOpen: at('lighting').parentElement.open,
   focus: {target: identify(active), control: controls.find(key => at(key) === active) ?? null,
    ring: active.matches(':focus-visible')},
   nodes: Object.fromEntries(Object.keys(nodes).map(key => [key, node(key)])),
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   visibility: {holder: at('holder').checked, holderDisabled: at('holder').disabled, paths: at('paths').checked,
    tool: at('tool').checked, limits: document.getElementById('showlimits').checked},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [at('warning').dataset.level, ...['title', 'hit', 'missing', 'scope', 'contact'].map(key => at(key).textContent)],
    panel: camWorkspace.getViewState(), region: at('region').value, quality: at('quality').value},
   stock: [stock.revision, stock.removed, stock.region?.id ?? '', stock.quality, await digest(stock.heights)],
   identity: [sim === owner, sim.stock === stock, sim.safety === monitor, sim.currentParameters === mount,
    result === job, model === part, assembly === assemblyModel, stock.heights === outline],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, motion},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, on, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-holder',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.holder = {applicable: false, reason: 'tablet inspector flow'};
   return;
  }
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-inspector', 'reference', 'report.json'));
  assert.equal(hash(raw), inspectorHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: inspectorHash, state: 'stop'};
  page.on('console', message => {
   if (message.type() === 'error') record.errors.push('console: ' + message.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, {nodes, controls});
  const session = await page.context().newCDPSession(page);
  try {
   await session.send('DOM.enable');
   await session.send('CSS.enable');
   const expected = {dock: 'edit', lighting: false, holder: false, tool: true, paths: false};
   async function capture(state, image = false, scroll) {
    await page.waitForFunction(({dock, lighting, holder, tool, paths, scroll}) => {
     const content = document.querySelector('.inspector-content');
     const rect = document.getElementById('view').getBoundingClientRect();
     return document.body.dataset.dock === dock && document.querySelector('.sim-lighting').open === lighting &&
      document.getElementById('sim-transparent').checked === holder &&
      document.getElementById('sim-show-tool').checked === tool &&
      document.getElementById('sim-show-paths').checked === paths &&
      cameraFrame?.width === rect.width && cameraFrame?.height === rect.height &&
      (scroll === undefined || content.scrollTop === (scroll === 'bottom' ? content.scrollHeight - content.clientHeight : scroll));
    }, {...expected, scroll});
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(w => w.sample())};
    if (image) {
     const {root} = await session.send('DOM.getDocument');
     row.fonts = {};
     for (const key of fontKeys) {
      const {nodeId} = await session.send('DOM.querySelector', {nodeId: root.nodeId, selector: nodes[key]});
      row.fonts[key] = (await session.send('CSS.getPlatformFontsForNode', {nodeId})).fonts;
     }
     if (!probe) {
      const file = mode + '-' + state + '.png';
      const png = await page.screenshot();
      fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
      row.shot = {file, hash: hash(png)};
     }
    }
    record.states.push(row);
    const {holder, holderDisabled, paths, tool} = row.visibility;
    console.log(mode, state, row.nodes.scroll.scroll[1], row.focus.target, +holder, +holderDisabled, +paths, +tool,
     row.project.revision);
    return row;
   }

   const base = await capture('stop', true);
   const priorStop = prior.states[0];
   assert.deepEqual([base.nodes.canvas.box, base.camera.frame, base.sim.clock, base.stock.at(-1), base.project.motion],
    [priorStop.canvas, priorStop.camera.frame, priorStop.sim.clock, priorStop.stock.at(-1), prior.paths.hash]);
   assert.ok(base.sim.paused && !base.sim.acknowledged && base.identity.every(Boolean));
   assert.deepEqual(base.sim.collision.slice(0, 3), ['shank', 'stock', true]);
   assert.match(base.nodes.holderCaption.text, /^Porta-ferramentas translúcido/);
   assert.ok(!base.visibility.holderDisabled && !base.visibility.holder);

   let revision = base.project.revision;
   record.tape = [];
   async function step(state, type, control, options = {}) {
    const before = record.states.at(-1);
    const start = before.nodes[control];
    assert.ok(start.visible && start.hit[4][0], state + ' hit target');
    const {center} = start;
    const {key, delta, image = false, scroll, change = {}, input} = options;
    Object.assign(expected, change);
    record.tape.push({state, control, selector: nodes[control], center, type, ...(key && {key}), ...(delta && {delta})});
    if (type === 'tap') await page.touchscreen.tap(...center);
    else if (type === 'key') {
     assert.equal(before.focus.control, control);
     await page.keyboard.press(key);
    } else {
     await page.mouse.move(...center);
     await page.mouse.wheel(...delta);
    }
    const row = await capture(state, image, scroll);
    const trusted = row.events.filter(e => e.trusted);
    const inputs = trusted.filter(e => e.type === 'input');
    assert.deepEqual(inputs.map(e => e.control), input ? [input] : [], state + ' input');
    if (input) revision++;
    assert.deepEqual(row.project, {...base.project, revision}, state + ' project');
    for (const key of ['identity', 'sim', 'stock']) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.deepEqual(row.camera.view, base.camera.view, state + ' camera');
    assert.equal(row.visibility.holderDisabled, !row.visibility.tool, state + ' availability');
    assert.equal(row.visibility.limits, base.visibility.limits);
    if (type === 'wheel') assert.ok(trusted.some(e => e.type === 'wheel' && e.insideScroll && e.delta[1] === delta[1]), state);
    else if (type === 'key') {
     const domKey = key === 'Space' ? ' ' : key;
     assert.deepEqual(trusted.filter(e => e.key === domKey).map(e => e.type), ['keydown', 'keyup']);
     assert.equal(row.focus.control, control);
     assert.equal(trusted.filter(e => e.type === 'click').length, input ? 1 : 0);
    } else if (!options.disabled) {
     assert.ok(trusted.some(e => e.type === 'pointerdown' && e.pointer === 'touch' && e.control === control), state);
     assert.ok(trusted.some(e => e.type === 'click' && e.control === control), state);
    } else {
     assert.ok(start.disabled || control === 'holderLabel', state);
     assert.ok(!trusted.some(e => e.type === 'click' && e.control === 'holder'), state);
    }
    return row;
   }

   const wheel = (state, amount, scroll) => step(state, 'wheel', 'scroll', {delta: [0, amount], scroll});
   await step('holder-box-on', 'tap', 'holder', {change: {holder: true}, input: 'holder', image: true});
   await step('holder-enter', 'key', 'holder', {key: 'Enter'});
   await step('holder-space-off', 'key', 'holder', {key: 'Space', change: {holder: false}, input: 'holder', image: true});
   await step('holder-label-on', 'tap', 'holderLabel', {change: {holder: true}, input: 'holder'});
   if (base.nodes.scroll.scroll[1]) await wheel('scroll-top-for-paths', -3000, 0);
   await step('paths-on', 'tap', 'paths', {change: {paths: true}, input: 'paths', image: true});
   await wheel('scroll-lighting', 3000, 'bottom');
   await step('lighting-open', 'tap', 'lighting', {change: {lighting: true}});
   await step('tool-off', 'tap', 'tool', {change: {tool: false}, input: 'tool'});
   await wheel('scroll-disabled-holder', -3000, 0);
   await step('holder-box-disabled', 'tap', 'holder', {disabled: true, image: true});
   await step('holder-label-disabled', 'tap', 'holderLabel', {disabled: true});
   await step('folded', 'tap', 'fold', {change: {dock: ''}});
   const restored = await step('returned', 'tap', 'restore', {change: {dock: 'edit'}});
   assert.equal(restored.nodes.scroll.scroll[1], 0);
   await wheel('scroll-tool', 3000, 'bottom');
   await step('tool-on', 'tap', 'tool', {change: {tool: true}, input: 'tool'});
   await wheel('scroll-enabled-holder', -3000, 0);
   await step('paths-off', 'tap', 'paths', {change: {paths: false}, input: 'paths'});
   await step('holder-label-off', 'tap', 'holderLabel', {change: {holder: false}, input: 'holder'});
   await wheel('scroll-close-lighting', 560, 560);
   const final = await step('lighting-closed', 'tap', 'lighting', {change: {lighting: false}});
   assert.deepEqual(final.visibility, base.visibility);
   assert.equal(final.lightingOpen, base.lightingOpen);
   const initialScroll = base.nodes.scroll.scroll[1];
   await wheel('scroll-return', initialScroll - final.nodes.scroll.scroll[1], initialScroll);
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
