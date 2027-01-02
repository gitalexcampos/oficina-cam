// @ts-check
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const app=resolve('portable-output/Oficina-CAM.html');
assert.equal(createHash('sha256').update(readFileSync(app)).digest('hex'),
 '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
export function program(){
 const model=photoBlock(50,40,12);
 const source={key:'stl-1',name:'T.stl',size:684,lastModified:42};
 const {p}=JSON.parse(readFileSync('artifacts/131/default-face/reference/classic-draft.json','utf8')).worker.request;
 const operations=[30,31,33,10,4].map((toolNumber,i)=>({id:i+1,name:'T-test-'+i,
  toolNumber,selected:i!==1,parameters:structuredClone(p)}));
 const raw=serializeProject({name:'T-test',modelName:source.name,originalModel:model,source,
  setup:{marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock'},tools:[],operations,
  draft:{name:'Face',toolNumber:1,parameters:p}});
 assert.deepEqual(parseProject(raw).operations.map(e=>e.toolNumber),[30,31,33,10,4]);
 return raw;
}
export async function load(browser,raw,code='pt'){
 const page=await browser.newPage({viewport:{width:1510,height:900},locale:code==='pt'?'pt-BR':code,
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(9000);
 await page.addInitScript(()=>{delete window.showOpenFilePicker});
 await page.goto(pathToFileURL(app).href);
 const [file]=await Promise.all([page.waitForEvent('filechooser'),page.click('#startup-open')]);
 await file.setFiles({name:'T-test.ofcam',mimeType:'application/json',buffer:Buffer.from(raw)});
 await page.waitForFunction(()=>entries.length===5);
 const saved=await page.evaluate(()=>entries.map(({id,name,toolNumber,selected,parameters})=>
  ({id,name,toolNumber,selected,parameters})));
 assert.deepEqual(saved.map(x=>x.toolNumber),[30,31,33,10,4]);
 assert.equal(saved[1].selected,false);
 return {page,errors,saved};
}
