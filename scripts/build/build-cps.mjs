import {buildSync} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'../..');
let cached;
export function cpsWorkerBytes(){
 if(cached)return cached;
 const license=fs.readFileSync(path.join(root,'node_modules/@jitl/quickjs-singlefile-browser-release-sync/LICENSE'),'utf8');
 const result=buildSync({
  entryPoints:[path.join(root,'src/workers/cps-worker.js')],bundle:true,platform:'browser',format:'iife',
  target:'es2022',write:false,legalComments:'inline',banner:{js:'/*\n'+license+'\n*/'},
  // The browser variant embeds the WASM bytes. No relative lookup is needed.
  define:{'import.meta.url':'"file:///oficina-quickjs/"'}
 });
 const code=result.outputFiles[0].text;
 if(/(?:^|\W)(?:eval|import)\s*\(\s*[^)]|new Function\s*\(/.test(code))throw Error('Unexpected dynamic code in CPS worker');
 cached=Buffer.from(code);return cached;
}
