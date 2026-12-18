import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const script=fileURLToPath(new URL('../../../scripts/release/collect-desktop-artifacts.mjs',import.meta.url));
const version='0.79.0',product='Oficina CAM',slug='oficina-cam',commit='fixture-commit';
const fixtures=[
 {platform:'linux-x64',target:'x86_64-unknown-linux-gnu',files:[['deb',`${slug}_${version}_amd64.deb`],['appimage',`${product}_${version}_amd64.AppImage`]]},
 {platform:'windows-x64',target:'x86_64-pc-windows-msvc',files:[['nsis',`${product}_${version}_x64-setup.exe`],['msi',`${product}_${version}_x64_en-US.msi`]]},
 {platform:'macos-arm64',target:'aarch64-apple-darwin',files:[['dmg',`${product}_${version}_aarch64.dmg`]]},
 {platform:'macos-x64',target:'x86_64-apple-darwin',files:[['dmg',`${product}_${version}_x64.dmg`]]}
];
function write(root,relative,bytes){const file=path.join(root,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}
function run(root,fixture){return spawnSync(process.execPath,[script,fixture.platform,fixture.target],{cwd:root,encoding:'utf8',env:{...process.env,GITHUB_SHA:commit}});}
for(const fixture of fixtures){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-artifact-test-'));
 try{
  write(root,'package.json',JSON.stringify({version,name:slug}));
  write(root,'src-tauri/tauri.conf.json',JSON.stringify({productName:product}));
  const bundle=path.join('src-tauri','target',fixture.target,'release','bundle');
  for(const [directory,name] of fixture.files){
   write(root,path.join(bundle,directory,name),Buffer.from(`REAL INSTALLER: ${fixture.platform}/${name}`));
   write(root,path.join(bundle,directory,'helpers',name),'NESTED BUILD RESOURCE');
   write(root,path.join(bundle,directory,name.replace(version,'0.78.0')),'STALE VERSION');
   write(root,path.join(bundle,directory,name.replace(/_(amd64|aarch64|x64)(?=[_.-])/,'_wrongarch')),'WRONG ARCHITECTURE');
  }
  if(fixture.platform==='linux-x64'){
   write(root,path.join(bundle,'appimage','linuxdeploy-x86_64.AppImage'),'LINUXDEPLOY HELPER');
   write(root,path.join(bundle,'appimage','appimagetool-x86_64.AppImage'),'APPIMAGETOOL HELPER');
   write(root,path.join(bundle,'appimage',`${product}.AppDir`,'usr','bin','helper.AppImage'),'APPDIR CONTENT');
   write(root,path.join(bundle,'private-project.ofcam'),'PRIVATE PROJECT');
  }
  const result=run(root,fixture);
  assert.equal(result.status,0,fixture.platform+': '+result.stderr);
  const assets=path.join(root,'release-assets'),manifest=JSON.parse(fs.readFileSync(path.join(assets,`manifest-${fixture.platform}.json`),'utf8'));
  assert.equal(manifest.platform,fixture.platform);
  assert.equal(manifest.target,fixture.target);
  assert.equal(manifest.version,version);
  assert.equal(manifest.commit,commit);
  assert.equal(manifest.files.length,fixture.files.length);
  assert.equal(fs.readdirSync(assets).length,fixture.files.length+1,'Only final installers and their manifest may ship');
  for(let i=0;i<fixture.files.length;i++){
   const [directory,name]=fixture.files[i],expected=fs.readFileSync(path.join(root,bundle,directory,name)),file=manifest.files[i];
   assert.equal(file.name,`Oficina-CAM_${version}_${fixture.platform}${path.extname(name)}`);
   assert.deepEqual(fs.readFileSync(path.join(assets,file.name)),expected,'Helper was collected instead of installer');
   assert.equal(file.bytes,expected.length);
   assert.equal(file.sha256,crypto.createHash('sha256').update(expected).digest('hex'));
  }
  // Helpers and an older release must not substitute for a missing installer.
  const [directory,name]=fixture.files.at(-1);
  fs.unlinkSync(path.join(root,bundle,directory,name));
  const missing=run(root,fixture);
  assert.notEqual(missing.status,0);
  assert.match(missing.stderr,/encontrados 0/);
  // Ambiguous final outputs still fail rather than choosing an arbitrary file.
  write(root,path.join(bundle,directory,name),'FIRST');
  const alternate=name.startsWith(product+'_')?name.replace(product+'_',slug+'_'):name.replace(slug+'_',product+'_');
  write(root,path.join(bundle,directory,alternate),'SECOND');
  const duplicate=run(root,fixture);
  assert.notEqual(duplicate.status,0);
  assert.match(duplicate.stderr,/encontrados 2/);
 }finally{
  const parent=path.resolve(os.tmpdir());
  assert.equal(path.dirname(root),parent);
  assert.ok(path.basename(root).startsWith('oficina-artifact-test-'));
  fs.rmSync(root,{recursive:true,force:true});
 }
}
console.log('PASS: six final installers collected across four targets; Linux helpers, nested resources and stale versions excluded; hashes verified; missing/ambiguous outputs rejected.');
