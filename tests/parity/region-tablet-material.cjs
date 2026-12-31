// @ts-check
// Exercise all material choices with the real tablet select at the first XYZ stop.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const materials = [
 ['default', 'Padrão'], ['walnut', 'Madeira · Nogueira'], ['oak', 'Madeira · Carvalho'],
 ['pine', 'Madeira · Pinus'], ['ipe', 'Madeira · Ipê'], ['peroba', 'Madeira · Peroba'], ['mdf', 'MDF'],
 ['plywood', 'Compensado'], ['aluminum', 'Alumínio'], ['graphite', 'Grafite'], ['steel', 'Aço']
];
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', dock: '.app-inspector', scroll: '.inspector-content',
 tab: '#tab-simulation', fold: '.touch-fold', restore: '.touch-restore', material: '#sim-material',
 materialLabel: 'label:has(> #sim-material)', materialNote: '.sim-inspection .sim-material-note',
 surface: '.sim-inspection-heading', mode: '#sim-lighting', angle: '#sim-light-angle', contrast: '#sim-contrast',
 paths: '#sim-show-paths', view: '#sim-view', holder: '#sim-transparent',
 holderLabel: 'label:has(> #sim-transparent)', quality: '#sim-quality', region: '#sim-region',
 warning: '#sim-safety', contact: '#sim-contact', timeline: '#sim-timeline', progress: '#sim-progress'
};

function observe(nodes) {
 const at = key => document.querySelector(nodes[key]);
 const owner = sim;
 const stock = sim.stock;
 const monitor = sim.safety;
 const parameters = sim.currentParameters;
 const job = result;
 const part = model;
 const mount = assembly;
 const identify = node => node?.id || [...(node?.classList ?? [])].join('.') || node?.localName || null;
 const events = [];
 const kinds = ['focusin', 'focusout', 'keydown', 'keyup', 'input', 'change', 'pointerdown', 'pointerup', 'click', 'wheel'];
 function log(event) {
  events.push({type: event.type, target: identify(event.target), key: event.key ?? null, pointer: event.pointerType ?? null,
   trusted: event.isTrusted, value: event.target?.value ?? null, revision: projectRevision,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null,
   insideScroll: at('scroll').contains(event.target)});
 }
 for (const kind of kinds) document.addEventListener(kind, log, true);

 function measure(el) {
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const css = getComputedStyle(el);
  const styles = ['display', 'visibility', 'color', 'backgroundColor', 'pointerEvents', 'padding', 'outline',
   'outlineOffset', 'fontFamily', 'fontSize', 'fontWeight'];
  return {box: [x, y, width, height], center, visible,
   hit: visible && center ? el.contains(document.elementFromPoint(...center)) : false,
   text: el.textContent.trim(), value: el.value ?? null, hidden: el.hidden, disabled: el.disabled ?? null,
   checked: el.checked ?? null,
   role: el.getAttribute('role'), label: el.getAttribute('aria-label'), selected: el.getAttribute('aria-selected'),
   scroll: [el.scrollTop, el.scrollHeight, el.clientHeight], css: Object.fromEntries(styles.map(key => [key, css[key]]))};
 }

 async function sample() {
  const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', value)),
   byte => byte.toString(16).padStart(2, '0')).join('');
  const canvas = at('canvas');
  const select = at('material');
  const focus = document.activeElement;
  const collision = monitor.event;
  const appearance = stockAppearance();
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock,
   focus: {target: identify(focus), control: Object.keys(nodes).find(key => at(key) === focus) ?? null,
    ring: focus.matches(':focus-visible')},
   nodes: Object.fromEntries(Object.entries(nodes).map(([key, selector]) => [key, measure(document.querySelector(selector))])),
   material: {index: select.selectedIndex, value: select.value, text: select.selectedOptions[0].textContent,
    options: [...select.options].map(option => [option.value, option.textContent, option.disabled, option.hasAttribute('data-wood')])},
   appearance, frame: [canvas.width, canvas.height,
    await digest(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data)],
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [at('warning').dataset.level, at('contact').textContent], panel: camWorkspace.getViewState(),
    region: at('region').value, quality: at('quality').value, view: at('view').value,
    overlays: ['sim-show-paths', 'sim-show-tool', 'sim-transparent', 'showlimits'].map(id => document.getElementById(id).checked)},
   stock: [stock.revision, stock.removed, stock.quality, stock.region?.id ?? '', await digest(stock.heights)],
   identity: [sim === owner, sim.stock === stock, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part, assembly === mount],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version,
    paths: await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)))},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const kind of kinds) document.removeEventListener(kind, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-material',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.material = {applicable: false, reason: 'tablet material select'};
   return;
  }
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-inspector', 'reference', 'report.json'));
  assert.equal(hash(raw), inspectorHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: inspectorHash, state: 'stop'};
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, nodes);
  try {
   async function capture(state, options = {}) {
    const {dock = 'edit', material, shot = false, scroll} = options;
    await page.waitForFunction(({dock, material, scroll}) => {
     const canvas = document.getElementById('view').getBoundingClientRect();
     const content = document.querySelector('.inspector-content');
     return document.body.dataset.dock === dock && cameraFrame.width === canvas.width && cameraFrame.height === canvas.height &&
      (material === undefined || document.getElementById('sim-material').value === material) &&
      (scroll === undefined || content.scrollTop === scroll);
    }, {dock, material, scroll});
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
    console.log(mode, state, row.focus.target, row.material.value, row.project.revision, row.frame[2].slice(0, 12));
    return row;
   }

   const base = await capture('stop', {shot: true});
   const earlier = prior.states[0];
   assert.deepEqual([base.nodes.canvas.box, base.sim.clock, base.stock, base.project.paths],
    [earlier.canvas, earlier.sim.clock, earlier.stock, prior.paths.hash]);
   assert.ok(base.sim.paused && !base.sim.acknowledged && base.identity.every(Boolean));
   assert.deepEqual(base.sim.collision.slice(0, 3), ['shank', 'stock', true]);
   assert.deepEqual(base.material.options.map(option => option.slice(0, 2)), materials);
   assert.equal(base.material.value, 'default');
   assert.deepEqual(base.appearance, {material: 'default', contrast: .6, lightAngle: 315 * Math.PI / 180, lighting: 'studio'});
   record.tape = [];
   record.effects = [];
   let revision = base.project.revision;
   const last = () => record.states.at(-1);

   async function step(state, type, control, options = {}) {
    const {key, delta, material, holder} = options;
    const before = last();
    const node = before.nodes[control];
    const center = node?.center ?? null;
    record.tape.push({state, type, control, selector: nodes[control] ?? null, center, ...(key && {key}), ...(delta && {delta})});
    if (type === 'key') await page.keyboard.press(key);
    else {
     assert.ok(node.visible && node.hit, state + ' hit target');
     if (type === 'tap') await page.touchscreen.tap(...center);
     else {
      await page.mouse.move(...center);
      await page.mouse.wheel(...delta);
     }
    }
    const row = await capture(state, options);
    const events = row.events.filter(event => event.trusted);
    const changes = events.filter(event => event.type === 'input' || event.type === 'change');
    const changeTarget = material !== undefined ? ['sim-material', material] : holder !== undefined ? ['sim-transparent', 'on'] : null;
    assert.deepEqual(changes.map(event => [event.type, event.target, event.value]),
     changeTarget ? [['input', ...changeTarget], ['change', ...changeTarget]] : [], state);
    if (material !== undefined) {
     assert.equal(before.focus.control, 'material');
     assert.equal(row.focus.control, 'material');
     // The capture listener observes the revision before each event's handlers run.
     assert.deepEqual(changes.map(event => event.revision), [revision, revision + 1]);
     revision += 2;
     assert.equal(row.material.text, materials[row.material.index][1]);
     assert.deepEqual(row.frame.slice(0, 2), before.frame.slice(0, 2));
     record.effects.push({state, from: before.material.value, to: material, before: before.frame[2], after: row.frame[2],
      changed: before.frame[2] !== row.frame[2]});
    } else {
     assert.deepEqual(row.material, before.material, state);
     if (holder !== undefined) {
      assert.deepEqual(changes.map(event => event.revision), [revision, revision + 1]);
      revision++;
      assert.equal(row.nodes.holder.checked, holder);
     }
    }
    assert.deepEqual(row.project, {...base.project, revision}, state);
    const overlays = base.sim.overlays.slice();
    overlays[2] = holder ?? before.nodes.holder.checked;
    assert.deepEqual(row.sim, {...base.sim, overlays}, state + ' sim');
    for (const field of ['stock', 'identity']) assert.deepEqual(row[field], base[field], state + ' ' + field);
    assert.deepEqual(row.appearance, {...base.appearance, material: row.material.value}, state);
    assert.deepEqual(row.camera.view, base.camera.view, state);
    if (row.dock === 'edit') assert.deepEqual(row.camera, base.camera, state);
    if (type === 'key') {
     const domKey = key === 'Space' ? ' ' : key;
     assert.ok(events.some(event => event.type === 'keydown' && event.key === domKey &&
      event.target === before.focus.target), state);
    } else if (type === 'tap') {
     assert.ok(events.some(event => event.type === 'pointerdown' && event.pointer === 'touch'), state);
     assert.ok(events.some(event => event.type === 'click' && event.pointer === 'touch'), state);
    } else {
     assert.ok(events.some(event => event.type === 'wheel' && event.insideScroll && event.delta[1] === delta[1]), state);
    }
    return row;
   }

   async function focusMaterial(phase) {
    assert.equal(last().nodes.holder.checked, false);
    if (!last().nodes.holderLabel.hit) {
     await step(phase + '-scroll-holder', 'wheel', 'scroll', {delta: [0, -3000], scroll: 0});
    }
    await step(phase + '-holder-label', 'tap', 'holderLabel', {holder: true});
    assert.equal(last().focus.control, 'holder');
    await step(phase + '-holder-space', 'key', 'holder', {key: 'Space', holder: false});
    assert.equal(last().focus.control, 'holder');
    await step(phase + '-tab-material', 'key', 'holder', {key: 'Tab'});
    assert.equal(last().focus.control, 'material');
    assert.equal(last().focus.ring, true);
   }
   await focusMaterial('out');
   for (const [material] of materials.slice(1)) {
    await step('next-' + material, 'key', 'material', {key: 'ArrowDown', material,
     shot: ['walnut', 'mdf', 'aluminum', 'steel'].includes(material)});
   }
   const steel = last();
   await step('folded', 'tap', 'fold', {dock: ''});
   const restored = await step('restored', 'tap', 'restore');
   assert.equal(restored.nodes.scroll.scroll[0], steel.nodes.scroll.scroll[0]);
   await focusMaterial('back');
   for (const [material] of materials.slice(0, -1).reverse()) {
    await step('prev-' + material, 'key', 'material', {key: 'ArrowUp', material});
   }
   const offset = base.nodes.scroll.scroll[0] - last().nodes.scroll.scroll[0];
   if (offset) await step('scroll-return', 'wheel', 'scroll', {delta: [0, offset], scroll: base.nodes.scroll.scroll[0]});
   const final = last();
   assert.deepEqual(final.appearance, base.appearance);
   assert.deepEqual(final.material, base.material);
   assert.equal(record.effects.length, 20);
   assert.ok(record.effects.every(effect => effect.changed), 'adjacent materials must change the canvas in this fixture');
   function frame(state) {
    return record.states.find(row => row.state === state).frame[2];
   }
   record.palette = materials.map(([material, title]) => {
    const forward = frame(material === 'default' ? 'out-tab-material' : 'next-' + material);
    const reverse = frame(material === 'steel' ? 'back-tab-material' : 'prev-' + material);
    assert.equal(forward, reverse, material + ' same canvas in both directions');
    return {material, title, forward, reverse};
   });
   assert.equal(new Set(record.palette.map(entry => entry.forward)).size, materials.length);
   record.revision = [base.project.revision, final.project.revision];
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
