// Read-only measurements of two unsigned validation builds on the same runner.
// Use package names, not glob order: a reused Cargo target can contain both builds.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const [root,platform,target,output]=process.argv.slice(2);
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version;
const dist=path.join(root,'desktop-dist');
const release=path.join(process.env.CARGO_TARGET_DIR,target,'release');
const base=path.join(release,'bundle');
const formats={
 'windows-x64':[['nsis','.exe'],['msi','.msi']],
 'linux-x64':[['appimage','.AppImage'],['deb','.deb']],
 'macos-arm64':[['dmg','.dmg']], 'macos-x64':[['dmg','.dmg']]
};
const size=file=>fs.lstatSync(file).isDirectory()?fs.readdirSync(file).reduce((n,f)=>n+size(path.join(file,f)),0):fs.lstatSync(file).size;
const binary=platform.startsWith('macos')?path.join(base,'macos','Oficina CAM.app'):path.join(release,platform==='windows-x64'?'oficina-cam.exe':'oficina-cam');
const report={version,platform,target,commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),desktopBytes:size(dist),applicationBytes:size(binary),installers:[]};
for(const [folder,extension] of formats[platform]){
 const dir=path.join(base,folder);
 const matches=fs.readdirSync(dir).filter(f=>f.endsWith(extension)&&['Oficina CAM','oficina-cam'].some(p=>f.startsWith(p+'_'+version+'_')));
 assert.equal(matches.length,1,folder+' '+version);
 const file=path.join(dir,matches[0]);
 assert.ok(fs.lstatSync(file).isFile());
 const bytes=fs.readFileSync(file);
 const item={file:matches[0],bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 assert.ok(item.bytes>0);
 if(extension==='.deb')item.installedKiB=Number(execFileSync('dpkg-deb',['-f',file,'Installed-Size'],{encoding:'utf8'}).trim());
 report.installers.push(item);
}
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
