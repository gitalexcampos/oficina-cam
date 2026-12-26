// These checks need only public fixtures, a Chromium executable and playwright-core.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const app = path.join(root, 'portable-output');
const site = path.join(root, 'site');
const desktop = path.join(root, 'desktop-dist');
const evidence = path.join(app, 'browser-checks');
fs.mkdirSync(evidence, {recursive: true});

for (const [script, ...args] of [
  ['development-browser'],
  ['boot-browser', app],
  ['manual-browser', site, evidence],
  ['language-browser', app],
  ['turkish-browser', app],
  ['origin-hole-browser', app],
  ['opencv-worker'],
  ['rotary-default-machine-browser', app, evidence],
  ['rotary-heights-browser', app, evidence],
  ['rotary-loader-browser', app, site, '-', desktop],
]) {
  console.log('Running ' + script);
  execFileSync(process.execPath, [path.join(import.meta.dirname, script + '.cjs'), ...args],
    {cwd: root, stdio: 'inherit', windowsHide: true});
}
