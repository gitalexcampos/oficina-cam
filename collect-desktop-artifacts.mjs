import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [platform,target]=process.argv.slice(2);
const expected={
 'windows-x64':{target:'x86_64-pc-windows-msvc',extensions:['.exe','.msi']},
 'linux-x64':{target:'x86_64-unknown-linux-gnu',extensions:['.deb','.AppImage']},
 'macos-arm64':{target:'aarch64-apple-darwin',extensions:['.dmg']},
 'macos-x64':{target:'x86_64-apple-darwin',extensions:['.dmg']}
}[platform];
if(!expected||target!==expected.target)throw Error('Plataforma ou target inválido.');
const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
const source=path.resolve('src-tauri','target',target,'release','bundle'),output=path.resolve('release-assets');
const all=[];
function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const name=path.join(dir,entry.name);if(entry.isSymbolicLink())continue;if(entry.isDirectory())visit(name);else if(entry.isFile()&&expected.extensions.includes(path.extname(entry.name)))all.push(name);}}
visit(source);
fs.mkdirSync(output,{recursive:true});
const manifest=[];
for(const extension of expected.extensions){
 const matches=all.filter(name=>path.extname(name)===extension);
 if(matches.length!==1)throw Error(`Esperado um instalador ${extension}, encontrados ${matches.length}.`);
 const name=`Oficina-CAM_${version}_${platform}${extension}`,bytes=fs.readFileSync(matches[0]);
 fs.writeFileSync(path.join(output,name),bytes);
 manifest.push({name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});
}
fs.writeFileSync(path.join(output,`manifest-${platform}.json`),JSON.stringify({version,platform,target,commit:process.env.GITHUB_SHA??null,files:manifest},null,2)+'\n');
console.log(JSON.stringify(manifest));
