import fs from 'node:fs';
import {buildSync} from 'esbuild';
import {cpsWorkerBytes,bundleQuickJS} from './build-cps.mjs';
import path from 'node:path';

// Source modules have normal, relative ESM imports. The browser, Web Workers,
// offline bundler and Tauri share the same stable public URLs.
const root = path.resolve(import.meta.dirname, '../../src');
const files = new Map();
const publicTypes = new Set(['.js', '.html', '.css', '.txt', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.ico', '.wasm']);
for (const entry of fs.readdirSync(root, {recursive: true, withFileTypes: true})) {
  if (!entry.isFile() || !publicTypes.has(path.extname(entry.name))) continue;
  const file = path.join(entry.parentPath, entry.name);
  const relative = path.relative(root, file).split(path.sep).join('/');
  // OpenCV and its license ship in their own versioned directory.
  const name = relative.startsWith('vendor/opencv-') ? relative : entry.name;
  if (files.has(name)) throw Error('Duplicate runtime asset: ' + name);
  files.set(name, file);
}

export const runtimeNames = Object.freeze([...files.keys()].sort());

export function sourcePath(name) {
  const file = files.get(name);
  if (!file) throw Error('Unknown runtime asset: ' + name);
  return file;
}

// The XML parser is part of the offline module in all editions. Keep third-party
// names scoped inside the generated reader and retain both licenses during minification.
let svgReader;
function bundleSvgReader(){
  const notices=['./saxes-LICENSE.txt','../../node_modules/xmlchars/LICENSE']
    .map(file=>fs.readFileSync(new URL(file,import.meta.url),'utf8')).join('\n');
  if(notices.includes('*/'))throw Error('Invalid license notice');
  const code=buildSync({
    entryPoints:[sourcePath('svg-xml.js')],bundle:true,platform:'browser',target:'es2022',
    format:'iife',globalName:'oficinaSvgReader',write:false,legalComments:'inline'
  }).outputFiles[0].text;
  return '/*! saxes and xmlchars\n'+notices+'*/\n'+code+'\nexport const parseSvgGeometry=oficinaSvgReader.parseSvgGeometry;\n';
}

// Static ESM imports in the app are single-line and relative. Only adapt the
// module specifier. Worker URLs and lazy rotary modules are already public URLs.
export function runtimeSource(name) {
  if(name==='svg-xml.js')return svgReader??=bundleSvgReader();
  const file = sourcePath(name);
  const source = fs.readFileSync(file, 'utf8');
  if (!name.endsWith('.js') || file.startsWith(path.join(root, 'vendor') + path.sep)) return source;
  return source.replace(/^(import\s+(?:[^\r\n'"]*?\bfrom\s*)?)(['"])(\.\.?\/[^'"\r\n]+)\2/gm,
    (_, statement, quote, specifier) => {
      const target = path.resolve(path.dirname(file), specifier);
      const asset = path.basename(target);
      if (sourcePath(asset) !== target) throw Error('Invalid import in ' + name + ': ' + specifier);
      return statement + quote + './' + asset + quote;
    });
}

let pluginWorker,objectWorker;
export function runtimeBytes(name) {
  if (name === 'plugin-object-worker.js') return objectWorker??=Buffer.from(buildSync({
    entryPoints:[sourcePath(name)],bundle:true,platform:'browser',target:'es2022',format:'iife',write:false,
    define:{process:'{"env":{"OFICINA_CAM_CORE_JS":"1"}}'},logOverride:{'duplicate-object-key':'silent'}
  }).outputFiles[0].contents);
  if (name === 'plugin-worker.js') return pluginWorker??=bundleQuickJS('src/plugins/plugin-worker.js');
  if (name === 'cps-worker.js') return cpsWorkerBytes();
  return name.endsWith('.js') ? Buffer.from(runtimeSource(name)) : fs.readFileSync(sourcePath(name));
}
