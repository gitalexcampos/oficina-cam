import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'site');
const build = spawnSync(process.execPath, ['portable.mjs', output], {
  cwd: root,
  stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);
const portable = path.join(output, 'Oficina-CAM.html');
fs.copyFileSync(portable, path.join(output, 'index.html'));
fs.unlinkSync(portable);
fs.writeFileSync(path.join(output, '.nojekyll'), '');
fs.writeFileSync(path.join(output, 'CNAME'), 'app.oficinacam.com\n');
const manual = spawnSync(process.execPath, ['build-manual.mjs', output], {cwd: root, stdio: 'inherit'});
if (manual.error) throw manual.error;
if (manual.status !== 0) process.exit(manual.status || 1);
console.log('GitHub Pages: site/index.html, site/manual.html, site/manual-en.html, site/manual-es.html e site/.nojekyll');
