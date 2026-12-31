// @ts-check
// Compare exact seed and sweep bytes. The CLI and Wasm adapters use only local fixtures.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createStock} from '../../src/simulation/simulation.js';
import {detailOracle} from './detail-oracle.mjs';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',sha,'--','src','tests/auto/assembly','tests/auto/kernel'],{windowsHide:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const root='native/target/';
const oracle=detailOracle();
assert.equal(oracle.ncHash,'8557003277caa200eaa24ecd138ff5dae786b6331d6de641dfd169f604c50205');
const rough={operation:'parallel',tool:'flat',diameter:4,step:1,resolution:2,allowance:0,top:0,marginX:0,marginY:0};
const finish={...rough,tool:'ball',diameter:2,step:.2};
const scenarios=[];

function sample(name,result,region,steps=null){
  const s=createStock(result,{quality:'detail',region});
  const p=result.p;
  const rest=result.restStock??result.operations?.[0]?.result.restStock;
  const source=rest??result.stockEnvelope;
  const values=source?.heights??source?.cells??[];
  const input=new Float64Array(20+values.length);
  input.set([s.nx,s.ny,s.dx,s.dy,s.x0,s.y0,...result.modelSize,p.top,result.limits?.stockTop??NaN,
    p.bottomMargin??0,p.allowance,rest?2:source?1:0,source?.nx??0,source?.ny??0,source?.h??0,
    rest?.x0??0,rest?.y0??0,s.requestedSpacing]);
  input.set(values,20);
  const initial={hash:hash(s.initialHeights),removed:0,revision:1,reset:true};
  const observed=steps??[initial];
  assert.deepEqual(observed[0],initial);
  const commands=observed.slice(1).map(op=>{
    if(op.reset)return [0,0,0,0,0,0,0,0];
    assert.ok(op.tool==='flat'||op.tool==='ball');
    return [op.tool==='flat'?1:2,op.radius,...op.a,...op.b];
  });
  const expected=observed.map(op=>({
    hash:op.hash,
    meta:[s.top,s.bottom,s.maxInitialHeight,s.sourceResolution??0,op.removed,op.revision],
  }));
  scenarios.push({name,input,commands,count:s.sampleCount,expected});
}

const modelSize=oracle.size;
const stages=[rough,finish].map(p=>({result:{modelSize,p,paths:[]}}));
sample('assembly',{modelSize,p:rough,operations:stages},oracle.region,oracle.steps);
const prior={x0:0,y0:0,nx:400,ny:200,h:1,heights:new Float64Array(400*200).fill(-1)};
prior.heights[79*400+249]=-4;
const part={modelSize,p:finish,paths:[]};
sample('rest',{...part,restStock:prior},oracle.region);
sample('envelope',{...part,limits:{stockTop:-5},stockEnvelope:{...prior,cells:prior.heights}},oracle.region);
// The margin is only partially covered. Include one non-finite predecessor cell.
const small={modelSize:[12,9,5],p:{...rough,diameter:3,step:.6,top:.5,marginX:.5,marginY:1,bottomMargin:.25,allowance:.12},
  limits:{stockTop:-2.25},paths:[]};
const window={id:'margin',x0:-.5,x1:12.5,y0:-1,y1:10};
const restStock={h:.25,nx:50,ny:40,x0:-.25,y0:-.5,
  heights:Float64Array.from({length:2000},(_,i)=>i===537?NaN:i%50===10?.35:i%7-6)};
const stockEnvelope={h:.3,nx:40,ny:30,cells:Float64Array.from({length:1200},(_,i)=>i%13===0?0:-4.7)};
sample('margin-envelope',{...small,stockEnvelope},window);
sample('margin-rest',{...small,restStock},window);
sample('first-operation',{...small,stockEnvelope,operations:[{result:{...small,restStock}},...stages]},window);

function checkNative({name,input,commands,count,expected}){
  const values=new Float64Array(1+input.length+8*commands.length);
  values[0]=input.length;
  values.set(input,1);
  values.set(commands.flat(),1+input.length);
  const record=(count+6)*8;
  const bytes=execFileSync(root+'debug/examples/detail_frames.exe',[],{
    input:Buffer.from(values.buffer),maxBuffer:record*expected.length+1024,windowsHide:true,
  });
  assert.equal(bytes.length,record*expected.length);
  for(const [i,e] of expected.entries()){
    const from=i*record;
    const meta=Array.from({length:6},(_,j)=>bytes.readDoubleLE(from+8*j));
    const frame=bytes.subarray(from+48,from+record);
    assert.deepEqual({hash:hash(frame),meta},e,name+' #'+i);
  }
  console.log('native',name,expected.length,count);
}

async function checkWeb(){
  const {chromium}=createRequire(import.meta.url)('playwright-core');
  const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  try{
    const page=await browser.newPage({offline:true,serviceWorkers:'block'});
    // Fulfilled locally for Web Crypto. No server, project or network request.
    await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Stock test</title>'}));
    await page.goto('http://127.0.0.1/');
    const wasm=readFileSync(root+'wasm32-unknown-unknown/debug/examples/detail_wasm.wasm');
    const probe=await page.evaluateHandle(async source=>{
      const module=await WebAssembly.compile(Uint8Array.from(atob(source),s=>s.charCodeAt(0)));
      if(WebAssembly.Module.imports(module).length)throw Error('unexpected import');
      return (await WebAssembly.instantiate(module)).exports;
    },wasm.toString('base64'));
    for(const {name,input,commands,count,expected} of scenarios){
      const data=Buffer.from(input.buffer).toString('base64');
      const actual=await page.evaluate(async({api,data,commands,count})=>{
        const values=Uint8Array.from(atob(data),s=>s.charCodeAt(0));
        const ptr=api.reserve(values.length/8);
        new Uint8Array(api.memory.buffer,ptr,values.length).set(values);
        api.start();
        if(api.cells()!==count)throw Error('unexpected dimensions');
        const frames=[];
        for(let i=0;i<=commands.length;i++){
          if(i){
            new Float64Array(api.memory.buffer,ptr,8).set(commands[i-1]);
            api.step();
          }
          const meta=Array.from(new Float64Array(api.memory.buffer,api.metadata(),6));
          const view=new Uint8Array(api.memory.buffer,api.heights(),count*8);
          const digest=await crypto.subtle.digest('SHA-256',view);
          const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
          frames.push({meta,hash});
        }
        return frames;
      },{api:probe,data,commands,count});
      assert.deepEqual(actual,expected,name);
      console.log('wasm',name,actual.length,count);
    }
    console.log('Edge',browser.version());
  }finally{
    await browser.close();
  }
}

for(const sample of scenarios)checkNative(sample);
if(process.argv.includes('--web'))await checkWeb();
console.log('PASS samples',scenarios.reduce((sum,s)=>sum+s.count*s.expected.length,0));
console.log('final',oracle.steps.at(-1));
console.log('reference',hash(JSON.stringify(scenarios.map(s=>s.expected))));
