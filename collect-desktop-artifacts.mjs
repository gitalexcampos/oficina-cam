import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [platform,target]=process.argv.slice(2);
const expected={
 'windows-x64':{target:'x86_64-pc-windows-msvc',bundles:[['nsis','.exe',/^x64-setup\.exe$/],['msi','.msi',/^x64_[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]+)*\.msi$/]]},
 'linux-x64':{target:'x86_64-unknown-linux-gnu',bundles:[['deb','.deb',/^amd64\.deb$/],['appimage','.AppImage',/^amd64\.AppImage$/]]},
 'macos-arm64':{target:'aarch64-apple-darwin',bundles:[['dmg','.dmg',/^aarch64\.dmg$/]]},
 'macos-x64':{target:'x86_64-apple-darwin',bundles:[['dmg','.dmg',/^x64\.dmg$/]]}
}[platform];
if(!expected||target!==expected.target)throw Error('Plataforma ou target inválido.');
const {version,name:packageName}=JSON.parse(fs.readFileSync('package.json','utf8'));
const {productName}=JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json','utf8'));
if(!/^\d+\.\d+\.\d+$/.test(version)||typeof productName!=='string'||!productName||/[\\/]/.test(productName)||!/^[-a-z0-9]+$/.test(packageName))throw Error('Produto ou versão inválido.');
const source=path.resolve('src-tauri','target',target,'release','bundle'),output=path.resolve('release-assets');
// Tauri leaves packaging helpers (including their own .AppImage files) and
// expanded AppDir contents below bundle/. Only collect final product bundles.
const prefixes=[...new Set([productName,packageName])].map(name=>`${name}_${version}_`);
const installers=expected.bundles.map(([directory,extension,suffix])=>{
 const folder=path.join(source,directory);
 const matches=fs.readdirSync(folder,{withFileTypes:true}).filter(entry=>entry.isFile()&&!entry.isSymbolicLink()&&prefixes.some(prefix=>entry.name.startsWith(prefix)&&suffix.test(entry.name.slice(prefix.length))));
 if(matches.length!==1)throw Error(`Esperado um instalador ${productName} ${version} ${platform} (${extension}) em bundle/${directory}, encontrados ${matches.length}.`);
 return {extension,file:path.join(folder,matches[0].name)};
});
fs.mkdirSync(output,{recursive:true});
const manifest=[];
for(const {extension,file} of installers){
 const name=`Oficina-CAM_${version}_${platform}${extension}`,bytes=fs.readFileSync(file);
 fs.writeFileSync(path.join(output,name),bytes);
 manifest.push({name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
}
fs.writeFileSync(path.join(output,`manifest-${platform}.json`),JSON.stringify({version,platform,target,commit:process.env.GITHUB_SHA??null,files:manifest},null,2)+'\n');
console.log(JSON.stringify(manifest));
