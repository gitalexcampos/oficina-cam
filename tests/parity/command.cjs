// Directed acceptance of real egui text, Tab, button and output, never NC.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {command}=require('./preview-fixture.cjs');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const folder=resolve('artifacts/131/command');
const out=file=>join(folder,file);
const modes=['classic','landscape','portrait'];
const refusal='Não foi possível calcular: Faceamento · Parâmetros devem ser números positivos até 1000000.';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const proof={sha,fixtures:{},runs:[]};
const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style><canvas></canvas></html>';
const origin='http://127.0.0.1:18435';

function prepare(mode){
 const {line,oracle}=command(mode,'draft',sha);
 const edit=command(mode,'edit',sha);
 const invalid=read('artifacts/131/face-command/reference/'+mode+'-invalid.json');
 assert.equal(invalid.raw,'1/0');
 assert.equal(invalid.ui.message,refusal);
 // Remove the reference diameter before the probe receives the request.
 // A successful output must depend on the user's actual edition.
 const fixture=Buffer.from(line.toString().replace(/\bdiameter=[0-9a-f]{16}/,'diameter=4010000000000000'));
 assert.notDeepEqual(fixture,line);
 assert.equal(edit.line.toString().replace(/\bdiameter=[0-9a-f]{16}/,'diameter=4010000000000000'),fixture.toString());
 fs.writeFileSync(out(mode+'.request'),fixture);
 fs.writeFileSync(out(mode+'-draft.oracle'),oracle);
 fs.writeFileSync(out(mode+'-edit.oracle'),edit.oracle);
 const base=read('artifacts/131/ref-'+mode+'/05-tab-3.json');
 assert.equal(base.sha,sha);
 assert.equal(base.dpr,1);
 const field=id=>base.fields.find(f=>f.id===id);
 const button=field('generate');
 assert.ok(button.visible&&!button.disabled);
 assert.equal(button.label,'Calcular percurso →');
 proof.fixtures[mode]={size:base.size,button:button.box,editor:field('diameter').box,
  request:hash(fixture),draft:hash(oracle),edit:hash(edit.oracle)};
}
function middle([x,y,w,h]){return [x+w/2,y+h/2]}
async function run(browser,assets,mode,route){
 const f=proof.fixtures[mode];
 const [width,height]=f.size;
 const touch=mode!=='classic';
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch:touch,serviceWorkers:'block'});
 const row={mode,route,errors:[],traces:[],passed:false};
 proof.runs.push(row);
 const page=await context.newPage();
 page.on('pageerror',e=>row.errors.push(String(e).slice(0,180)));
 await context.route('**/*',req=>{
  const url=new URL(req.request().url());
  const asset=url.pathname==='/request'?['application/octet-stream',fs.readFileSync(out(mode+'.request'))]:assets[url.pathname];
  return url.origin===origin&&asset?req.fulfill({contentType:asset[0],body:asset[1]}):req.abort();
 });
 const state=()=>page.evaluate(()=>window.command131.state());
 const click=async rect=>touch?page.touchscreen.tap(...middle(rect)):page.mouse.click(...middle(rect));
 const wait=async suffix=>page.waitForFunction(v=>window.command131.state().endsWith(v),suffix,{timeout:5500});
 try {
  await page.goto(origin);
  await page.evaluate(async ({touch,route})=>{
   if(route==='absent')Object.defineProperty(navigator,'gpu',{value:undefined});
   const {default:init,BrowserCommand}=await import('/command_web.js');
   await init();
   const probe=window.command131=new BrowserCommand();
   const load=async path=>new Uint8Array(await (await fetch(path)).arrayBuffer());
   await probe.start(document.querySelector('canvas'),await load('/normal'),await load('/bold'),await load('/request'),touch,false);
  },{touch,route});
  await wait('4|2|None|idle');
  row.backend=(await state()).split('|')[0];
  assert.equal(row.backend,route==='auto'?'BrowserWebGpu':'Gl');
  for(const [raw,n,expected] of [['6,5','6.5','draft'],['1/4 in','6.35','edit'],['1/0','NaN',null]]){
   await click(f.editor);
   await page.waitForFunction(()=>window.command131.state().includes('|Some(0)|'),null,{timeout:5500});
   await page.keyboard.press('Control+a');
   await page.keyboard.type(raw,{delay:42});
   await page.keyboard.press('Tab');
   await wait('|'+n+'|2|Some(1)|idle');
   const trace={raw,before:await state()};
   row.traces.push(trace);
   assert.equal(await page.evaluate(()=>window.command131.output().length),0);
   if(expected==='draft'){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    trace.image=hash(await page.screenshot({path:out(route+'-'+mode+'.png')}));
   }
   await click(f.button);
   await wait(expected?'|ok':'|'+refusal);
   trace.after=await state();
   const bytes=Buffer.from(await page.evaluate(()=>Array.from(window.command131.output())));
   trace.bytes=bytes.length;
   trace.output=hash(bytes);
   if(expected)assert.equal(trace.output,f[expected]);else assert.equal(bytes.length,0);
  }
  assert.deepEqual(row.errors,[]);
  row.passed=true;
 }catch(e){
  row.error=String(e).slice(0,300);
  row.last=await state().catch(()=>null);
 }finally{
  console.log(route,mode,row.passed,row.traces.length,row.last||'',row.error||'');
  await context.close();
 }
}
async function main(){
 fs.mkdirSync(folder,{recursive:true});
 for(const mode of modes)prepare(mode);
 if(process.argv.includes('--prepare')){console.log(proof.fixtures.classic);return;}
 const font=name=>['font/ttf',fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf'))];
 const assets={'/':['text/html',html],'/normal':font('segoeui'),'/bold':font('segoeuib'),
  '/command_web.js':['text/javascript',fs.readFileSync(out('command_web.js'))],
  '/command_web_bg.wasm':['application/wasm',fs.readFileSync(out('command_web_bg.wasm'))]};
 proof.assets=Object.fromEntries(Object.entries(assets).map(([path,[,body]])=>[path,hash(body)]));
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  proof.browser=browser.version();
  for(const route of ['auto','absent'])for(const mode of modes){
   await run(browser,assets,mode,route);
   if(!proof.runs.at(-1).passed)break;
  }
 }finally{await browser.close(); fs.writeFileSync(out('report.json'),JSON.stringify(proof,null,2)+'\n');}
 assert.ok(proof.runs.length===6&&proof.runs.every(r=>r.passed),'incomplete command evidence');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
