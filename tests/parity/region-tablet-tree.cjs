// Reference for disclosures in the Project tree of a paused fixed assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const selectors = {
 project: '.touch-project', restore: '.touch-restore', collapse: '.touch-collapse', fold: '.touch-fold',
 viewport: '.viewport', canvas: '#view', tree: '.project-tree', scroll: '.project-tree .tree-scroll',
 treeFiles: '.touch-files', treeTitle: '.touch-tree-title strong', treeFooter: '#project-autosave-status',
 openFile: '#ribbon-project-open', saveFile: '#ribbon-project-save', importModel: '#ribbon-model',
 root: '.tree-root > summary', rootDetails: '.tree-root', projectName: '#tree-project-name',
 units: '.project-unit-row', unit: '#project-unit', configurationHeading: '.configuration-heading',
 configurationImport: '#configuration-import', configurationNew: '#configuration-new',
 configList: '#configuration-list', configRow: '.configuration-row[data-active="true"]',
 config: '.configuration-row[data-active="true"] .configuration-select',
 configMark: '.configuration-row[data-active="true"] .configuration-mark',
 configLabel: '.configuration-row[data-active="true"] .configuration-label',
 configOffset: '.configuration-row[data-active="true"] .configuration-link',
 configCount: '.configuration-row[data-active="true"] .configuration-count',
 configMore: '.configuration-row[data-active="true"] .configuration-more', configContent: '#configuration-content',
 configMenu: '#configuration-menu', processor: '#tree-post-processor',
 models: '#tree-models-heading', modelDetails: 'details:has(> #tree-models-heading)',
 modelsMore: '#tree-models-heading + .touch-context', singleModel: '#tree-model',
 modelTree: '.asm-tree', model: '.asm-tree [data-instance="i1"]',
 modelMore: '.asm-tree [data-instance="i1"] + .touch-context', modelMenu: '.asm-menu', addModel: '#asm-add',
 setup: '#tree-setup', origin: '#tree-origin', fixtures: '#tree-fixtures',
 operations: '#operations-folder > summary', operationDetails: '#operations-folder', count: '#tree-count',
 program: '#program-list', empty: '#program-empty', draftList: '#draft-list', draft: '.draft-row',
 draftOpen: '.draft-open', draftMore: '.draft-row button:nth-child(2)', draftDiscard: '.draft-row button:nth-child(3)',
 recalculate: '#program-recalculate', tabs: '#project-tabs', activeTab: '#project-tabs [role="tab"][aria-selected="true"]',
 projectTabStrip: '#project-tabs [role="tablist"]',
 inspector: '.app-inspector', inspectorTabs: '.inspector-tabs', inspectorContent: '.inspector-content',
 timeline: '#sim-timeline', progress: '#sim-progress', warning: '#sim-safety', contact: '#sim-contact'
};
const fontKeys = ['project', 'restore', 'collapse', 'treeTitle', 'openFile', 'saveFile', 'importModel', 'root',
 'projectName', 'units', 'unit', 'configurationHeading', 'configMark', 'configLabel', 'configOffset', 'configCount',
 'configMore', 'processor', 'models', 'modelsMore', 'model', 'modelMore', 'addModel', 'setup', 'origin', 'fixtures',
 'operations', 'count', 'draftOpen', 'draftMore', 'draftDiscard', 'treeFooter', 'activeTab'];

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
 const observed = ['project', 'restore', 'collapse', 'root', 'config', 'models', 'operations', 'scroll'];
 const kinds = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'focusin', 'focusout', 'keydown', 'keyup', 'wheel'];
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
   focus: identity(document.activeElement), dock: document.body.dataset.dock});
 }
 for (const kind of kinds) document.addEventListener(kind, eventRecord, true);

 const rect = ({x, y, width, height}) => [x, y, width, height];
 const values = ['display', 'visibility', 'pointerEvents', 'position', 'overflowX', 'overflowY', 'boxSizing', 'fontFamily',
  'fontSize', 'fontWeight', 'lineHeight', 'whiteSpace', 'letterSpacing', 'writingMode', 'textOrientation', 'transform',
  'color', 'backgroundColor', 'padding', 'margin', 'border', 'borderRadius', 'outline', 'outlineOffset', 'boxShadow',
  'listStyleType', 'textOverflow'];
 const attributes = ['aria-label', 'aria-expanded', 'aria-pressed', 'aria-current', 'aria-controls',
  'aria-haspopup', 'aria-selected', 'role', 'title', 'open', 'data-active', 'data-stale', 'data-instance'];
 const containers = ['viewport', 'canvas', 'tree', 'scroll', 'treeFiles', 'rootDetails', 'configList', 'configRow',
  'configContent', 'modelDetails', 'modelTree', 'operationDetails', 'program', 'draftList', 'inspector',
  'inspectorTabs', 'inspectorContent', 'timeline', 'warning', 'tabs'];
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
   disclosure: [node('rootDetails').open, !node('configContent').hidden, node('modelDetails').open, node('operationDetails').open],
   nodes, focus: {target: identity(active), control: observed.find(key => node(key) === active) ?? null,
    ring: active.matches(':focus-visible')},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame, buffer: [canvas.width, canvas.height],
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    warning: [node('warning').dataset.level, ...['sim-alert-title', 'sim-alert-hit', 'sim-alert-missing',
     'sim-alert-scope', 'sim-state', 'sim-contact'].map(id => by(id).textContent)],
    overlays: ['showlimits', 'showpath', 'sim-show-paths', 'sim-show-tool'].map(id => by(id).checked),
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
 name: 'region-tablet-tree',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.tree = {applicable: false, reason: 'tablet disclosure and drawer flow'};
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

   async function settle(dock, disclosure, minScroll) {
    await page.waitForFunction(({dock, disclosure, minScroll}) => {
     const rect = document.getElementById('view').getBoundingClientRect();
     const sections = ['.tree-root', '#configuration-content', 'details:has(> #tree-models-heading)', '#operations-folder'];
     const states = sections.map((selector, i) => {
      const el = document.querySelector(selector);
      return i === 1 ? !el.hidden : el.open;
     });
     return document.body.dataset.dock === dock && states.every((value, i) => value === disclosure[i]) &&
      cameraFrame?.width === rect.width && cameraFrame?.height === rect.height &&
      document.querySelector('.project-tree .tree-scroll').scrollTop >= minScroll;
    }, {dock, disclosure, minScroll});
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
   }

   async function capture(state, dock, disclosure, minScroll = 0) {
    await settle(dock, disclosure, minScroll);
    const row = {state, ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.disclosure, row.nodes.scroll.scroll[1], row.focus.target, row.canvas);
    return row;
   }

   const allOpen = [true, true, true, true];
   const base = await capture('stop', 'edit', allOpen);
   const stop = matched.states[0];
   assert.deepEqual([base.canvas, base.camera.frame, base.sim.clock, base.stock.at(-1), base.project.paths],
    [stop.nodes.canvas.box, stop.camera, stop.clock, stop.stock.at(-1), stop.project.paths]);
   assert.ok(base.sim.paused && !base.sim.acknowledged && base.sim.collision?.[2] && base.identity.every(Boolean));
   record.reference = {report: hash(prior), state: 'stop'};
   record.tape = [];
   function stable(row) {
    for (const key of ['sim', 'stock', 'identity', 'project']) assert.deepEqual(row[key], base[key], row.state + ' ' + key);
    assert.deepEqual(row.camera.view, base.camera.view, row.state + ' camera');
   }

   async function step(state, type, control, disclosure, options = {}) {
    const {dock = 'tree', key, delta, minScroll} = options;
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
    const row = await capture(state, dock, disclosure, minScroll);
    stable(row);
    if (type === 'wheel') {
     assert.ok(row.events.some(e => e.type === 'wheel' && e.trusted &&
      e.delta?.[0] === delta[0] && e.delta?.[1] === delta[1]));
    } else {
     assert.ok(row.events.some(e => e.type === 'click' && e.trusted && e.control === control), state);
     if (type === 'key') {
      assert.ok(row.events.some(e => e.type === 'keydown' && e.trusted && e.control === control));
      assert.equal(row.focus.control, control);
     }
    }
    return row;
   }

   const open = await step('open', 'tap', 'project', allOpen);
   assert.equal(open.nodes.count.text, '0');
   assert.equal(open.nodes.draftOpen.text, 'Paralelo 3DRascunho · T2');
   assert.equal(open.nodes.draftDiscard.visible, false);
   const rootClosed = [false, true, true, true];
   const configClosed = [true, false, true, true];
   const modelsClosed = [true, true, false, true];
   const operationsClosed = [true, true, true, false];
   const root = await step('root-close', 'tap', 'root', rootClosed);
   assert.equal(root.nodes.units.hit?.[4]?.[0] ?? false, false);
   await step('root-open', 'tap', 'root', allOpen);
   const config = await step('config-close', 'tap', 'config', configClosed);
   assert.ok(!config.nodes.configContent.visible);
   await step('config-open-key', 'key', 'config', allOpen, {key: 'Enter'});
   const models = await step('models-close', 'tap', 'models', modelsClosed);
   assert.equal(models.nodes.model.hit?.[4]?.[0] ?? false, false);
   await step('models-open-key', 'key', 'models', allOpen, {key: 'Space'});
   if (mode === 'landscape') await step('scroll-operations', 'wheel', 'scroll', allOpen, {delta: [0, 320], minScroll: 1});
   const operations = await step('operations-close', 'tap', 'operations', operationsClosed);
   assert.equal(operations.nodes.draftOpen.hit?.[4]?.[0] ?? false, false);
   await step('operations-open', 'tap', 'operations', allOpen);
   let before = await step('models-close-before-fold', 'tap', 'models', modelsClosed);
   if (mode === 'landscape') {
    const scroll = before.nodes.scroll.scroll;
    if (scroll[1] < scroll[3] - before.nodes.scroll.client[1]) {
     before = await step('scroll-before-fold', 'wheel', 'scroll', modelsClosed, {delta: [0, 320], minScroll: 1});
    }
   }
   await step('recolher', 'tap', 'collapse', modelsClosed, {dock: ''});
   const reopened = await step('reabrir', 'tap', 'project', modelsClosed);
   record.returnScroll = [before.nodes.scroll.scroll[1], reopened.nodes.scroll.scroll[1]];
   assert.deepEqual(reopened.nodes.tree.box, open.nodes.tree.box);
   assert.equal(reopened.nodes.scroll.scroll[1], before.nodes.scroll.scroll[1]);
   if (mode === 'landscape') assert.ok(before.nodes.scroll.scroll[1] > 0);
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
