// @ts-check
import assert from 'node:assert/strict';
import {cpus,release,totalmem} from 'node:os';
import {readFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {hash,monitor} from './meter.mjs';
import {inputs} from './inputs.mjs';
import {portable,editor} from './editor.mjs';
import {control} from './face.mjs';
import {rotary} from './rotary.mjs';
import {workerRun} from './worker.mjs';
import {layerInputs,native,web} from './layers.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const command=(exe,args)=>execFileSync(exe,args,{windowsHide:true,encoding:'utf8'}).trim();
const git=(...args)=>command('git',args);
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const probe=process.argv[2]==='--probe';
const pairs=probe?1:4;
assert.equal(git('branch','--show-current'),'experiment/131-rust-paridade');
git('diff','--quiet',sha,'--','src','tests/helpers','tests/auto','benchmarks','scripts/build','package-lock.json');
git('diff','--quiet','9238876','--','native','cam-core');
const fileHash=file=>hash(readFileSync(file));
const bundle=fileHash('portable-output/Oficina-CAM.html');
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
const cases=await inputs();
const controls=JSON.parse(readFileSync(new URL('controls.json',import.meta.url),'utf8'));
assert.deepEqual(cases.map(c=>c.proof),controls);
const layers=layerInputs(sha);
const dir=mkdtempSync('artifacts/131/f2-'+(probe?'probe-':''));
console.log(dir);
const save=(name,data)=>writeFileSync(join(dir,name+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const bindgen='artifacts/test-tools/wasm-bindgen-0.2.131-x86_64-pc-windows-msvc/wasm-bindgen.exe';
command(bindgen,['--target','web','--no-typescript','--out-dir',dir,
 'native/ui/target/wasm32-unknown-unknown/debug/examples/scene_web.wasm']);
const meta={sha,code:git('rev-parse','HEAD'),probe,pairs,date:new Date().toISOString(),os:release(),arch:process.arch,
 cpu:cpus()[0].model,logical:cpus().length,ram:totalmem(),node:process.version,rust:command('rustc',['-V']),
 playwright:createRequire(import.meta.url)('playwright-core/package.json').version,bundle,
 native:fileHash('native/ui/target/debug/f2-host.exe'),wasm:fileHash(join(dir,'scene_web_bg.wasm')),
 glue:fileHash(join(dir,'scene_web.js')),layers:layers.seals,preview:hash(layers.oracle),proofs:cases.map(c=>c.proof)};
save('inputs',cases);
const meter=monitor();
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
try{
 const scope=await browser.newBrowserCDPSession();
 meta.browser=browser.version();
 meta.gpu=(await scope.send('SystemInfo.getInfo')).gpu.devices.map(({deviceString,driverVersion})=>({deviceString,driverVersion}));
 save('meta',meta);
 for(let i=0;i<pairs;i++){
  const row={};
  const order=arr=>i%2?arr.toReversed():arr;
  for(const test of order(cases)){
   const {page,errors}=await portable(browser);
   try{
    row[test.id]={ui:await meter.batch(scope,()=>editor(page,test))};
    for(const host of order(['node','edge'])){
     row[test.id][host]=await meter.batch(host==='node'?process.pid:scope,()=>workerRun(test,host==='edge'?page:null));
    }
    assert.deepEqual(errors,[]);
    console.log(i,test.id,'verified');
   }finally{await page.close();}
  }
  for(const host of order(['windows','wasm'])){
   const desktop=host==='windows';
   for(const arm of order(['control','rust'])){
    if(arm==='control'){
     row[host+'JS']=await control(desktop?null:browser,desktop?process.pid:scope,meter,layers.oracle);
    }else row[host]=desktop?await native(meter,layers.oracle):await web(meter,browser,scope,dir,layers);
   }
   console.log(i,row[host].backend);
  }
  row.fallback=await web(meter,browser,scope,dir,layers,true);
  row.rotary=await rotary(browser,scope,meter);
  assert.deepEqual(row.rotary.poses,[[0,36],[90,28],[180,36],[270,28]]);
  assert.equal(row.rotary.nc,'04879967e0e981488e43fb7fbe0310e081f3e8e23b09e1ad363e6e34ed326c42');
  assert.deepEqual([row.rotary.backend,row.rotary.angle,row.rotary.count],['canvas2d',0,161]);
  console.log(i,row.rotary.backend,row.rotary.count);
  save('pair-'+i,row);
 }
}finally{
 await browser.close();
 await meter.close();
}
