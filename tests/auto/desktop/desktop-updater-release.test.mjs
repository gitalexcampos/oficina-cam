import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createDesktopReleaseManifest,signatureText} from '../../../scripts/release/desktop-release-manifest.mjs';

const script=fileURLToPath(new URL('../../../scripts/release/collect-desktop-artifacts.mjs',import.meta.url));
const version='0.85.0',commit='test-source-commit',product='Oficina CAM';
const fixtures=[
 {id:'windows-x64',target:'x86_64-pc-windows-msvc',bundles:[['nsis',`${product}_${version}_x64-setup.exe`],['msi',`${product}_${version}_x64_en-US.msi`]]},
 {id:'linux-x64',target:'x86_64-unknown-linux-gnu',bundles:[['deb',`oficina-cam_${version}_amd64.deb`],['appimage',`${product}_${version}_amd64.AppImage`]]},
 {id:'macos-arm64',target:'aarch64-apple-darwin',bundles:[['dmg',`${product}_${version}_aarch64.dmg`],['macos',`${product}.app.tar.gz`]]},
 {id:'macos-x64',target:'x86_64-apple-darwin',bundles:[['dmg',`${product}_${version}_x64.dmg`],['macos',`${product}.app.tar.gz`]]}
];
const signature=(v=version)=>Buffer.from(`untrusted comment: test fixture\nZmFrZQ==\ntrusted comment: timestamp:1\tfile:test\tversion:${v}\nZmFrZQ==\n`).toString('base64');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-updater-test-'));
function write(relative,data){const p=path.join(root,relative);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);}
try{
 write('package.json',JSON.stringify({version,name:'oficina-cam'}));
 write('src-tauri/tauri.conf.json',JSON.stringify({productName:product,bundle:{createUpdaterArtifacts:true}}));
 for(const fixture of fixtures){
  for(const [folder,name] of fixture.bundles){
   const file=path.join('src-tauri','target',fixture.target,'release','bundle',folder,name);
   write(file,`TEST PACKAGE ${fixture.id} ${name}`);
   if(folder!=='dmg')write(file+'.sig',signature());
   write(path.join(path.dirname(file),'helpers',name),'DO NOT PUBLISH');
  }
  const collected=spawnSync(process.execPath,[script,fixture.id,fixture.target],{cwd:root,encoding:'utf8',env:{...process.env,GITHUB_SHA:commit}});
  assert.equal(collected.status,0,collected.stderr);
 }
 const summary='Oficina CAM '+version+' test release.';
 write('docs/releases/release-notes-'+version+'.md',summary+'\r\n\r\n### Downloads\r\n');
 const assets=path.join(root,'release-assets'),verified=[];
 const options={directory:assets,version,commit,pubkey:'test-key',date:'2026-12-07T00:00:00Z',verifySignature(args){verified.push(args);}};
 assert.deepEqual(createDesktopReleaseManifest(options),{installers:6,signedTargets:6,artifacts:14,version});
 assert.equal(verified.length,6,'Every update payload must reach the signature verifier');
 const update=JSON.parse(fs.readFileSync(path.join(assets,'latest.json'),'utf8'));
 assert.equal(update.notes,summary);
 assert.deepEqual(Object.keys(update.platforms).sort(),['darwin-aarch64','darwin-x86_64','linux-x86_64-appimage','linux-x86_64-deb','windows-x86_64-msi','windows-x86_64-nsis']);
 for(const [target,item] of Object.entries(update.platforms)){
  assert.equal(item.signature,signature());
  assert.ok(item.url.startsWith(`https://github.com/gitalexcampos/oficina-cam/releases/download/v${version}/Oficina-CAM_${version}_`));
  if(target.endsWith('-deb'))assert.ok(item.url.endsWith('.deb'));
  if(target.endsWith('-msi'))assert.ok(item.url.endsWith('.msi'));
  if(target.startsWith('darwin'))assert.ok(item.url.endsWith('.app.tar.gz'));
 }
 assert.equal(fs.readdirSync(assets).length,20,'Only packages, signatures, per-platform manifests, hashes and latest.json ship');
 const editions={};
 for(const language of ['de','es','fr','it','pl','pt','tr']){
  const bytes=Buffer.from('<html lang="'+language+'">Manual</html>');
  fs.writeFileSync(path.join(assets,'manual-'+language+'.html'),bytes);
  editions[language]={bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
 }
 const manuals={version,editions};
 assert.equal(createDesktopReleaseManifest({...options,manuals}).artifacts,21);
 const sums=fs.readFileSync(path.join(assets,'SHA256SUMS.txt'),'utf8');
 for(const [language,{sha256}] of Object.entries(editions))assert.ok(sums.includes(sha256+'  manual-'+language+'.html'));
 assert.throws(()=>createDesktopReleaseManifest({...options,manuals:{...manuals,version:'0.0.0'}}),/version/);
 fs.writeFileSync(path.join(assets,'manual-fr.html'),fs.readFileSync(path.join(assets,'manual-de.html')));
 assert.throws(()=>createDesktopReleaseManifest({...options,manuals}),/manual-fr/);
 for(const language of Object.keys(editions))fs.unlinkSync(path.join(assets,'manual-'+language+'.html'));
 assert.throws(()=>createDesktopReleaseManifest({...options,manuals}),/manual-de/);
 assert.throws(()=>createDesktopReleaseManifest({...options,verifySignature(){throw Error('Invalid cryptographic signature');}}),/Invalid cryptographic signature/);
 assert.throws(()=>signatureText(signature('0.84.0'),version),/versão/);
 const damaged=path.join(assets,`Oficina-CAM_${version}_windows-x64.exe`),original=fs.readFileSync(damaged);
 fs.writeFileSync(damaged,'TAMPERED');assert.throws(()=>createDesktopReleaseManifest(options),/Checksum divergente/);fs.writeFileSync(damaged,original);
 write('release-assets/private.ofcam','PRIVATE');assert.throws(()=>createDesktopReleaseManifest(options),/fora da lista pública/);fs.unlinkSync(path.join(assets,'private.ofcam'));
 const linuxManifest=path.join(assets,'manifest-linux-x64.json'),old=fs.readFileSync(linuxManifest,'utf8'),m=JSON.parse(old);
 m.files[0].updaterTarget='windows-x86_64-nsis';fs.writeFileSync(linuxManifest,JSON.stringify(m));assert.throws(()=>createDesktopReleaseManifest(options),/Destino de atualização/);fs.writeFileSync(linuxManifest,old);
 const sig=path.join(assets,`Oficina-CAM_${version}_linux-x64.deb.sig`);fs.unlinkSync(sig);assert.throws(()=>createDesktopReleaseManifest(options));
}finally{
 assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert.ok(path.basename(root).startsWith('oficina-updater-test-'));fs.rmSync(root,{recursive:true,force:true});
}
// No updater privilege is exposed to arbitrary renderer-provided endpoints.
const native=fs.readFileSync(new URL('../../../src-tauri/src/updater.rs',import.meta.url),'utf8');
assert.match(native,/releases\/latest\/download\/latest.json/);
assert.match(native,/matches_selection\(&pending.token/);
assert.match(native,/trusted_asset\(&update.download_url/);
assert.match(native,/update\.download/);
assert.match(native,/update\.install\(bytes\)/);
const config=JSON.parse(fs.readFileSync(new URL('../../../src-tauri/tauri.conf.json',import.meta.url),'utf8'));
assert.equal(config.bundle.createUpdaterArtifacts,true);assert.equal(config.plugins.updater.requireSignedVersion,true);
assert.ok(Buffer.from(config.plugins.updater.pubkey,'base64').toString().startsWith('untrusted comment: '));
assert.equal(config.plugins.updater.windows.installMode,'passive');
assert.equal(config.plugins.updater.endpoints[0],'https://github.com/gitalexcampos/oficina-cam/releases/latest/download/latest.json');
const workflow=fs.readFileSync(new URL('../../../.github/workflows/release.yml',import.meta.url),'utf8');
assert.match(workflow,/secrets\.TAURI_SIGNING_PRIVATE_KEY/);assert.match(workflow,/desktop-release-manifest.mjs/);
// Tauri 2.13 creates the signed macOS .app.tar.gz only when app is an explicit
// bundle target. A DMG's temporary app alone is not an updater-enabled target.
const macEntry=id=>workflow.split('- id: '+id)[1]?.split(/\n\s*- id:|\n    runs-on:/)[0]??'';
for(const id of ['macos-arm64','macos-x64'])assert.match(macEntry(id),/bundles: app,dmg/);
assert.match(macEntry('macos-arm64'),/os: macos-15-intel/);
assert.match(macEntry('macos-arm64'),/target: aarch64-apple-darwin/);
assert.match(macEntry('macos-arm64'),/test_target: x86_64-apple-darwin/);
assert.match(workflow,/cargo test --locked[^\n]+matrix\.test_target \|\| matrix\.target/);
assert.match(workflow,/cargo test --locked[^\n]+matrix\.target[^\n]+ --no-run/);
console.log('PASS: signed artifact collection and six bundle-specific update targets; mismatched versions, tampered artifacts, invalid signatures, wrong targets and private extras rejected. Native source and release signing contracts checked.');
