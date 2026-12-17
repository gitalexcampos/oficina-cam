import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ROTARY_ASSETS} from './dist/rotary-loader.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-rotary-'));
const sources=Object.fromEntries(ROTARY_ASSETS.map(file=>[file,fs.readFileSync(path.join(root,'dist',file),'utf8')]));
const build=(folder,...args)=>{
 const out=path.join(tmp,folder);
 execFileSync(process.execPath,['portable.mjs',out,'--separate-cad','--separate-opencv',...args],{cwd:root});
 return fs.readFileSync(path.join(out,'Oficina-CAM.html'),'utf8');
};
try{
 const web=build('web','--separate-rotary'),portable=build('portable');
 assert.match(fs.readFileSync(path.join(root,'build-pages.mjs'),'utf8'),/'--separate-rotary'/);
 assert.doesNotMatch(web,/<script[^>]*id="portable-rotary"|__ROTARY_REVISION__/);
 assert.match(web,/const revision='[0-9a-f]{16}'/);
 for(const [file,source] of Object.entries(sources)){
  assert.equal(fs.readFileSync(path.join(tmp,'web',file),'utf8'),source);
  assert(!web.includes(source.trim()),file+' is not in the web entry');
  assert(!web.includes(JSON.stringify(source).slice(1,-1)),file+' is not in workerCore');
 }
 const payload=portable.match(/<script type="application\/json" id="portable-rotary">([\s\S]*?)<\/script>/);
 assert(payload);
 assert.deepEqual(JSON.parse(payload[1]),sources);
 assert.deepEqual(fs.readdirSync(path.join(tmp,'portable')),['Oficina-CAM.html']);
 console.log('PASS: rotary modules and CSS split on web, embedded without execution in the portable HTML.');
}finally{
 fs.rmSync(tmp,{recursive:true,force:true});
}
