// @ts-check
// Reference for real lighting inputs on the first paused XYZ assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', scroll: '.inspector-content',
 restore: '.touch-restore', fold: '.touch-fold', tab: '#tab-simulation', lighting: 'details.sim-lighting > summary',
 mode: '#sim-lighting', modeLabel: 'label:has(> #sim-lighting)', angle: '#sim-light-angle',
 angleLabel: 'label[for="sim-light-angle"]', angleText: '#sim-light-angle-value',
 contrast: '#sim-contrast', contrastLabel: 'label[for="sim-contrast"]', contrastText: '#sim-contrast-value',
 material: '#sim-material', tool: '#sim-show-tool', paths: '#sim-show-paths', region: '#sim-region',
 quality: '#sim-quality', warning: '#sim-safety', contact: '#sim-contact',
 timeline: '#sim-timeline', time: '#sim-time', progress: '#sim-progress', play: '#sim-play'
};
const controls = ['restore', 'fold', 'lighting', 'mode', 'angle', 'contrast', 'scroll'];

function observe({nodes, controls}) {
 const at = key => document.querySelector(nodes[key]);
 const owner = sim;
 const stock = sim.stock;
 const monitor = sim.safety;
 const parameters = sim.currentParameters;
 const job = result;
 const part = model;
 const mounted = assembly;
 const events = [];
 const identify = el => el?.id || [...(el?.classList ?? [])].join('.') || el?.localName || null;
 const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'focusin', 'focusout',
  'input', 'change', 'keydown', 'keyup', 'wheel'];
 function on(event) {
  const control = controls.find(key => at(key)?.contains(event.target)) ?? null;
  if (event.type === 'pointermove' && !event.buttons && event.pointerType !== 'touch') return;
  events.push({type: event.type, control, target: identify(event.target), trusted: event.isTrusted,
   insideScroll: at('scroll').contains(event.target), pointer: event.pointerType ?? null, key: event.key ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null, shift: event.shiftKey ?? null,
   value: event.target?.value ?? null, delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null});
 }
 for (const type of types) document.addEventListener(type, on, true);

 function node(key) {
  const el = at(key);
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const hit = visible && center ? [.1, .5, .9].flatMap(v => [.1, .5, .9].map(u => {
   const target = document.elementFromPoint(x + width * u, y + height * v);
   return [el.contains(target), identify(target)];
  })) : null;
  const css = getComputedStyle(el);
  const names = ['display', 'visibility', 'pointerEvents', 'color', 'backgroundColor', 'fontFamily', 'fontSize',
   'fontWeight', 'padding', 'outline', 'outlineOffset', 'accentColor', 'touchAction'];
  return {box: [x, y, width, height], center, visible, hit, scroll: [el.scrollTop, el.scrollHeight, el.clientHeight],
   disabled: el.disabled ?? null, text: el.textContent.trim(), value: el.value ?? null,
   min: el.min ?? null, max: el.max ?? null, step: el.step ?? null, checked: el.checked ?? null,
   label: el.getAttribute('aria-label'), ring: el.matches(':focus-visible'),
   options: el.options ? [...el.options].map(option => [option.value, option.textContent, option.selected]) : null,
   css: Object.fromEntries(names.map(name => [name, css[name]]))};
 }

 async function sample() {
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
   value => value.toString(16).padStart(2, '0')).join('');
  const canvas = at('canvas');
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const frame = [canvas.width, canvas.height, await digest(pixels)];
  const collision = monitor.event;
  const appearance = stockAppearance();
  const grazing = appearance.lighting === 'raking';
  const elevation = grazing ? .22 : .8;
  const horizontal = Math.cos(elevation);
  const uniforms = [Math.cos(appearance.lightAngle) * horizontal, Math.sin(appearance.lightAngle) * horizontal,
   Math.sin(elevation), Math.max(0, Math.min(1, appearance.contrast)), grazing ? 1 : 0].map(Math.fround);
  const focus = document.activeElement;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], frame, dock: document.body.dataset.dock,
   lightingOpen: at('lighting').parentElement.open,
   focus: {target: identify(focus), control: controls.find(key => at(key) === focus) ?? null,
    ring: focus.matches(':focus-visible')},
   nodes: Object.fromEntries(Object.keys(nodes).map(key => [key, node(key)])),
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   light: {mode: at('mode').value, angle: Number(at('angle').value), contrast: Number(at('contrast').value),
    angleText: at('angleText').textContent, contrastText: at('contrastText').textContent, appearance},
   uniforms,
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [at('warning').dataset.level, ...['sim-alert-title', 'sim-alert-hit', 'sim-alert-missing',
     'sim-alert-scope', 'sim-state', 'sim-contact'].map(id => document.getElementById(id).textContent)],
    panel: camWorkspace.getViewState(), region: at('region').value, quality: at('quality').value,
    material: at('material').value, tool: at('tool').checked, paths: at('paths').checked},
   stock: [stock.revision, stock.removed, stock.quality, stock.region?.id ?? '', await digest(stock.heights)],
   identity: [sim === owner, sim.stock === stock, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part, assembly === mounted],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version,
    paths: await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)))},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, on, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-light',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.light = {applicable: false, reason: 'tablet lighting inspector'};
   return;
  }
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-inspector', 'reference', 'report.json'));
  assert.equal(hash(raw), inspectorHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: inspectorHash, state: 'stop'};
  record.uniformSource = {method: 'calculated from stockAppearance and the frozen WebGL upload formulas; not intercepted',
   sha: 'fe9df17bdc9875d3366f924650b79fb10d4da0c5', appearance: 'src/app/app.js:3072–3073',
   upload: 'src/simulation/stock-renderer.js:368–371', order: ['Light.x', 'Light.y', 'Light.z', 'Contrast', 'Raking'],
   precision: 'IEEE 754 binary32 (Math.fround)'};
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, {nodes, controls});
  const cdp = await page.context().newCDPSession(page);
  try {
   async function capture(state, options = {}) {
    const {dock = 'edit', scroll, shot = false} = options;
    await page.waitForFunction(({dock, scroll}) => {
     const canvas = document.getElementById('view').getBoundingClientRect();
     const content = document.querySelector('.inspector-content');
     return document.body.dataset.dock === dock && cameraFrame.width === canvas.width && cameraFrame.height === canvas.height &&
      (scroll === undefined || content.scrollTop === (scroll === 'bottom' ? content.scrollHeight - content.clientHeight : scroll));
    }, {dock, scroll});
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(w => w.sample())};
    if (shot && !probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.nodes.scroll.scroll[0], row.focus.target,
     row.light.mode, row.light.angle, row.light.contrast, row.frame[2].slice(0, 12), row.project.revision);
    return row;
   }

   const base = await capture('stop', {shot: true});
   const stop = prior.states[0];
   assert.deepEqual([base.nodes.canvas.box, base.camera.frame, base.sim.clock, base.stock, base.project.paths],
    [stop.canvas, stop.camera.frame, stop.sim.clock, stop.stock, prior.paths.hash]);
   assert.ok(base.sim.paused && !base.sim.acknowledged && base.identity.every(Boolean));
   assert.deepEqual(base.sim.collision.slice(0, 3), ['shank', 'stock', true]);
   assert.deepEqual(base.light, {mode: 'studio', angle: 315, contrast: 60, angleText: '315°', contrastText: '60%',
    appearance: {material: 'default', contrast: .6, lightAngle: 315 * Math.PI / 180, lighting: 'studio'}});
   record.tape = [];
   let revision = base.project.revision;
   const last = () => record.states.at(-1);

   async function step(state, type, control, options = {}) {
    const before = last();
    const start = before.nodes[control];
    const {key, delta, points, expected, changes, focus, open} = options;
    if (type === 'key') assert.equal(before.focus.control, control, state);
    else assert.ok(start.visible && start.hit[4][0], state + ' target');
    const {center} = start;
    const action = {state, type, control, selector: nodes[control], center,
     ...(key && {key}), ...(delta && {delta}), ...(points && {points})};
    record.tape.push(action);
    if (type === 'tap') await page.touchscreen.tap(...center);
    else if (type === 'key') await page.keyboard.press(key);
    else if (type === 'wheel') {
     await page.mouse.move(...center);
     await page.mouse.wheel(...delta);
    } else {
     for (const [i, [x, y]] of points.entries()) {
      await cdp.send('Input.dispatchTouchEvent', {type: i ? 'touchMove' : 'touchStart', touchPoints: [{x, y, id: 1}]});
     }
     await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    }
    const row = await capture(state, options);
    const events = row.events.filter(event => event.trusted);
    if (type === 'wheel') assert.ok(events.some(e => e.type === 'wheel' && e.insideScroll && e.delta[1] === delta[1]), state);
    if (type === 'key') {
     const domKey = key === 'Shift+Tab' ? 'Tab' : key;
     assert.ok(events.some(e => e.type === 'keydown' && e.control === control && e.key === domKey &&
      !!e.shift === (key === 'Shift+Tab')), state);
    }
    if (type === 'tap') {
     const eventType = ['angle', 'contrast'].includes(control) ? 'pointerdown' : 'click';
     assert.ok(events.some(e => e.type === eventType && e.control === control && e.pointer === 'touch'), state);
    }
    if (type === 'drag') {
     for (const kind of ['pointerdown', 'pointermove', 'pointerup']) {
      assert.ok(events.some(e => e.type === kind && e.control === control && e.pointer === 'touch'), state + ' ' + kind);
     }
    }
    const inputs = events.filter(event => event.type === 'input');
    assert.ok(inputs.every(e => e.control === control), state + ' input target');
    if (changes) assert.ok(inputs.length && row.light[control] !== before.light[control], state + ' changed value');
    else assert.equal(inputs.length, 0, state + ' no input');
    revision += inputs.length;
    assert.deepEqual(row.project, {...base.project, revision}, state + ' project');
    for (const key of ['sim', 'stock', 'identity']) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.deepEqual(row.camera.view, base.camera.view, state + ' camera');
    if (row.dock === 'edit') assert.deepEqual(row.camera, base.camera, state + ' framed camera');
    const {angle, contrast, mode: selected, appearance} = row.light;
    assert.ok(angle >= 0 && angle <= 360 && angle % 5 === 0);
    assert.ok(contrast >= 0 && contrast <= 100 && contrast % 5 === 0);
    assert.equal(row.light.angleText, angle + '°');
    assert.equal(row.light.contrastText, contrast + '%');
    assert.deepEqual(appearance, {material: base.sim.material, lighting: selected,
     lightAngle: angle * Math.PI / 180, contrast: contrast / 100});
    if (expected !== undefined) assert.equal(row.light[control], expected, state);
    if (focus !== undefined) assert.equal(row.focus.control, focus, state);
    if (open !== undefined) assert.equal(row.lightingOpen, open, state);
    return row;
   }

   const key = (state, control, value, options) => step(state, 'key', control, {key: value, ...options});
   const wheel = (state, amount, scroll) => step(state, 'wheel', 'scroll', {delta: [0, amount], scroll});
   await wheel('scroll-lighting', 3000, 'bottom');
   await step('studio-open', 'tap', 'lighting', {open: true, focus: 'lighting', shot: true});
   const studio = await key('focus-mode', 'lighting', 'Tab', {focus: 'mode'});
   const raking = await key('raking', 'mode', 'ArrowDown', {changes: true, expected: 'raking', shot: true});
   await key('focus-angle', 'mode', 'Tab', {focus: 'angle'});
   await key('angle-step', 'angle', 'ArrowRight', {changes: true, expected: 320});
   const lowAngle = await key('angle-min', 'angle', 'Home', {changes: true, expected: 0});
   const highAngle = await key('angle-max', 'angle', 'End', {changes: true, expected: 360});
   const [x, y, w, h] = highAngle.nodes.angle.box;
   const points = [.96, .81, .64, .43].map(f => [x + w * f, y + h / 2]);
   const dragged = await step('angle-drag', 'drag', 'angle', {points, changes: true, focus: 'angle'});
   assert.ok(dragged.light.angle > 0 && dragged.light.angle < 360);
   await key('focus-contrast', 'angle', 'Tab', {focus: 'contrast'});
   await key('back-angle', 'contrast', 'Shift+Tab', {focus: 'angle'});
   await key('back-mode', 'angle', 'Shift+Tab', {focus: 'mode'});
   await key('back-lighting', 'mode', 'Shift+Tab', {focus: 'lighting'});
   await key('forward-mode', 'lighting', 'Tab', {focus: 'mode'});
   await key('forward-angle', 'mode', 'Tab', {focus: 'angle'});
   await key('forward-contrast', 'angle', 'Tab', {focus: 'contrast'});
   const tappedContrast = await step('contrast-tap', 'tap', 'contrast', {changes: true, focus: 'contrast'});
   const lowContrast = await key('contrast-min', 'contrast', 'Home', {changes: true, expected: 0, shot: true});
   const highContrast = await key('contrast-max', 'contrast', 'End', {changes: true, expected: 100});
   const folded = await step('folded', 'tap', 'fold', {dock: '', open: true, shot: true});
   const returned = await step('returned', 'tap', 'restore', {open: true});
   assert.deepEqual([folded.light, returned.light], [highContrast.light, highContrast.light]);
   assert.equal(returned.nodes.scroll.scroll[0], highContrast.nodes.scroll.scroll[0]);

   // Tab from the lighting summary reaches the controls without clicking the slider track.
   await step('lighting-close-for-focus', 'tap', 'lighting', {focus: 'lighting', open: false});
   await step('lighting-reopen', 'tap', 'lighting', {focus: 'lighting', open: true});
   await key('focus-mode-return', 'lighting', 'Tab', {focus: 'mode'});
   await key('studio-return', 'mode', 'ArrowUp', {changes: true, expected: 'studio'});
   await key('focus-angle-return', 'mode', 'Tab', {focus: 'angle'});
   await key('angle-reset-max', 'angle', 'End', {changes: true, expected: 360});
   const pagedAngle = await key('angle-page-down', 'angle', 'PageDown', {changes: true});
   assert.ok(pagedAngle.light.angle >= 315 && pagedAngle.light.angle < 360);
   for (let angle = pagedAngle.light.angle - 5; angle >= 315; angle -= 5) {
    await key('angle-return-' + angle, 'angle', 'ArrowLeft', {changes: true, expected: angle});
   }
   await key('focus-contrast-return', 'angle', 'Tab', {focus: 'contrast'});
   for (const contrast of [90, 80, 70, 60]) {
    await key('contrast-return-' + contrast, 'contrast', 'PageDown', {changes: true, expected: contrast});
   }
   await step('lighting-closed', 'tap', 'lighting', {open: false});
   const initialScroll = base.nodes.scroll.scroll[0];
   const final = await wheel('scroll-return', initialScroll - last().nodes.scroll.scroll[0], initialScroll);
   assert.deepEqual(final.light, base.light);
   assert.equal(final.lightingOpen, base.lightingOpen);
   record.effects = {
    studioBeforeModeChange: [base.frame[2], studio.frame[2]],
    modeAtDefaults: [studio.frame[2], raking.frame[2]],
    directionAtRaking: [raking.frame[2], lowAngle.frame[2], highAngle.frame[2], dragged.frame[2]],
    contrastAtDraggedAngle: [dragged.frame[2], tappedContrast.frame[2], lowContrast.frame[2], highContrast.frame[2]],
    restoredDrawer: [highContrast.frame[2], returned.frame[2]],
    returnedDefaults: [base.frame[2], final.frame[2]]
   };
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
   await cdp.detach();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
