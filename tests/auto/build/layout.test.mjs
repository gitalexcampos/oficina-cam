import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {runtimeNames, runtimeSource, sourcePath} from '../../../scripts/build/sources.mjs';
import {ROTARY_ASSETS} from '../../../src/cam/rotary/rotary-loader.js';

const root = path.resolve(import.meta.dirname, '../../..');
const absolute = name => path.resolve(root, name);
const read = name => fs.readFileSync(absolute(name), 'utf8');
const exists = name => assert.ok(fs.statSync(absolute(name), {throwIfNoEntry: false})?.isFile(), name);

// CI and developer commands must point to files in a clean checkout.
const pkg = JSON.parse(read('package.json'));
const workflows = fs.readdirSync(absolute('.github/workflows')).filter(name => /\.ya?ml$/.test(name));
for (const text of [...Object.values(pkg.scripts), ...workflows.map(name => read('.github/workflows/' + name))]) {
  for (const [, entry] of text.matchAll(/\bnode\s+([\w./-]+\.[cm]?js)\b/g)) exists(entry);
}
for (const group of fs.readdirSync(absolute('tests/auto'), {withFileTypes: true})) {
  if (group.isDirectory()) assert.ok(pkg.scripts['test:' + group.name]?.includes('tests/auto/' + group.name + '/'), group.name);
}
assert.deepEqual(fs.readdirSync(root).filter(file => file.endsWith('.test.mjs')), []);

// Test the public namespace independently of the desktop archive. Catch broken
// relative imports that happen to resolve to a valid basename after bundling.
const assets = new Set(runtimeNames);
// Desktop keeps the actual ESM bindings, unlike the two flattened editions.
const redraw = await import('data:text/javascript;base64,'+Buffer.from(runtimeSource('camera-redraw.js')).toString('base64'));
const app = runtimeSource('app.js');
for (const name of ['createCameraRedraw','createProgressRedraw']) {
  assert.equal(typeof redraw[name], 'function');
  const binding = app.match(/^import \{([^}]+)\} from '\.\/camera-redraw\.js';/m);
  assert.ok(binding?.[1].split(',').map(s=>s.trim()).includes(name) && binding.index < app.indexOf('='+name+'('), name);
}
assert.equal(new Set(runtimeNames.map(name => name.toLowerCase())).size, assets.size);
for (const name of ['app.js', 'worker.js', 'desktop-bootstrap.js', ...ROTARY_ASSETS]) assert.ok(assets.has(name), name);
for (const name of ['../package.json', 'mcp-tools.json', 'desktop-private-test.stl', 'test.ofcam', 'toolpath.tap']) {
  assert.throws(() => sourcePath(name), /Unknown runtime asset/);
}
for (const name of runtimeNames) {
  if (!name.endsWith('.js') || name.startsWith('vendor/') || name.endsWith('.min.js')) continue;
  const file = sourcePath(name);
  const original = fs.readFileSync(file, 'utf8');
  const packaged = runtimeSource(name);
  const specifiers = text => [...text.matchAll(/^(?:import|export)\s+(?:[^\r\n'"]*?\bfrom\s*)?['"](\.\.?\/[^'"]+)['"]/gm)].map(m => m[1]);
  const expected = specifiers(original).map(relative => {
    const dependency = path.resolve(path.dirname(file), relative);
    const asset = path.basename(dependency);
    assert.equal(sourcePath(asset), dependency, name + ' → ' + relative);
    return './' + asset;
  });
  assert.deepEqual(specifiers(packaged), expected, name);
  for (const [, asset] of packaged.matchAll(/(?:new Worker|import)\(\s*['"](?:\.\/)?([\w.-]+\.js)['"]/g)) {
    assert.ok(assets.has(asset), name + ' → ' + asset);
  }
}
for (const [, asset] of runtimeSource('index.html').matchAll(/\b(?:href|src)="(?:\.\/)?([\w.-]+\.(?:js|css))"/g)) {
  assert.ok(assets.has(asset), 'index.html → ' + asset);
}
console.log('PASS: command entry points, ESM paths, workers and public asset names.');
