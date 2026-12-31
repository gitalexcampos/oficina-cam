// Isolated host for the same ToolRow. No app data, service worker, keyboard hook or network.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const { join, resolve } = require("node:path");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const folder = resolve("artifacts/131/web-editor");
const wasm = fs.readFileSync(join(folder,"tool_web_bg.wasm"));
const js = fs.readFileSync(join(folder,"tool_web.js"));
const font = fs.readFileSync(join(process.env.WINDIR, "Fonts/segoeui.ttf"));
const origin = "http://127.0.0.1:18431";
const hash = data => createHash("sha256").update(data).digest("hex");
const proof = {sha:"fe9df17bdc9875d3366f924650b79fb10d4da0c5", wasm:hash(wasm), js:hash(js), font:hash(font), runs:[]};
const modes = [
 ["classic",1440,900,1090,346,341,70],
 ["landscape",1024,768,715,307,303,78],
 ["portrait",768,1024,459,307,303,78],
];
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style>
<canvas id="editor"></canvas></html>`;
async function run(browser, route, mode) {
 const [key,w,h,x,y,width,height]=mode;
 const touch=key!=="classic";
 const context=await browser.newContext({locale:"pt-BR",viewport:{width:w,height:h},deviceScaleFactor:1,
  hasTouch:touch, serviceWorkers:"block"});
 const page=await context.newPage();
 const row={key,route,viewport:[w,h],touch,clip:{x,y,width,height},errors:[]};
 proof.runs.push(row);
 page.on("pageerror", e=>row.errors.push(String(e).slice(0,240)));
 page.on("console", m=>{if(m.type()==="error")row.errors.push(m.text().slice(0,200));});
 await context.route("**/*",async request=>{
  const url=new URL(request.request().url());
  if(url.origin!==origin)return request.abort();
  const entry={
   "/":["text/html",html],"/tool_web.js":["text/javascript",js],
   "/tool_web_bg.wasm":["application/wasm",wasm],"/local-font":["font/ttf",font],
  }[url.pathname];
  if(!entry)return request.abort();
  return request.fulfill({contentType:entry[0],body:entry[1]});
 });
 try {
  await page.goto(origin+"/");
  row.info=await page.evaluate(async ({route,touch})=>{
   const info={secure:isSecureContext,dpr:devicePixelRatio,exposed:!!navigator.gpu};
   if(route==="absent") Object.defineProperty(navigator,"gpu",{value:undefined});
   if(route==="device"){
    if(!globalThis.GPUAdapter) throw new Error("GPUAdapter unavailable");
    GPUAdapter.prototype.requestDevice=async()=>{window.injected=true;throw new Error("test: requestDevice refused");};
   }
   if(route==="null") Object.defineProperty(navigator,"gpu",{value:{requestAdapter:async()=>null}});
   const {default:init,BrowserProbe}=await import("/tool_web.js");
   await init();
   let probe=window.probe=new BrowserProbe();
   const font=new Uint8Array(await (await fetch("/local-font")).arrayBuffer());
   // A canvas already claimed by WebGPU cannot be reused for WebGL.
   // Limit the recovery to startup, before an editor or project has been opened.
   const first=document.querySelector("#editor");
   const start=async (canvas,glOnly)=>Promise.race([probe.start(canvas,font,touch,glOnly),
    new Promise((_,reject)=>setTimeout(()=>reject(new Error("startup timeout")),20000))]);
   try {
    await start(first,false);
   } catch (reason) {
    if (!info.exposed || String(reason).includes("startup timeout")) throw reason;
    info.firstFailure=String(reason).split("\n")[0].slice(0,128);
    probe.stop();
    const second=first.cloneNode(false);
    first.replaceWith(second);
    probe=window.probe=new BrowserProbe();
    await start(second,true);
   }
   info.injected=!!window.injected;
   return info;
  },{route,touch});
  await page.waitForFunction(()=>window.probe.state().includes("|4|2|"),null,{timeout:10000});
  if(route==="device")assert.ok(row.info.injected && row.info.firstFailure?.includes("requestDevice refused"));
  else assert.equal(row.info.firstFailure,undefined);
  row.start=await page.evaluate(()=>window.probe.state());
  if(route!=="auto")assert.ok(row.start.startsWith("Gl/"), row.start);
  const point=[x+60,y+45];
  if(touch)await page.touchscreen.tap(...point); else await page.mouse.click(...point);
  await page.waitForFunction(()=>window.probe.state().includes("Some(0)"),null,{timeout:5000});
  await page.keyboard.press("Control+a");
  await page.keyboard.type("6,5",{delay:60});
  await page.waitForFunction(()=>window.probe.state().endsWith("|6.5"),null,{timeout:5000});
  row.typed=await page.evaluate(()=>window.probe.state());
  await page.keyboard.press("Tab");
  await page.waitForFunction(()=>window.probe.state().endsWith("|6,5|2|Some(1)|6.5"),null,{timeout:5000});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  row.tab=await page.evaluate(()=>window.probe.state());
  const path=join(folder,route+"-"+key+".png");
  row.shot=hash(await page.screenshot({path,clip:row.clip}));
  assert.ok(row.tab.includes("|306.305283725|1800|false|"));
  await page.keyboard.press("Shift+Tab");
  await page.waitForFunction(()=>window.probe.state().includes("Some(0)"),null,{timeout:5000});
  await page.keyboard.press("Control+a");
  await page.keyboard.type("1/4 in",{delay:55});
  await page.keyboard.press("Tab");
  await page.waitForFunction(()=>window.probe.state().endsWith("|299.236700254|1800|true|6,35|2|Some(1)|6.35"),null,{timeout:5000});
  row.fraction=await page.evaluate(()=>window.probe.state());
  assert.deepEqual(row.errors,[]);
  row.passed=true;
 } catch(e) {
  row.injected=await page.evaluate(()=>!!window.injected).catch(()=>false);
  row.last=await page.evaluate(()=>window.probe?.state()).catch(()=>undefined);
  row.error=String(e).slice(0,360);
  await page.screenshot({path:join(folder,route+"-"+key+"-failure.png"),clip:row.clip}).catch(()=>{});
  row.passed=false;
 } finally {
  console.log(key,route,row.passed,row.tab||row.last,row.error||"",row.errors.slice(0,2));
  await context.close();
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 proof.browser=browser.version();
 try {
  for(const route of ["auto","absent","null","device"]){
   for(const mode of modes){
    await run(browser,route,mode);
    if(route!=="device"&&!proof.runs.at(-1).passed)break;
   }
  }
 } finally {
  fs.writeFileSync(join(folder,"report.json"),JSON.stringify(proof,null,2)+"\n");
  await browser.close();
 }
 assert.ok(proof.runs.length===12 && proof.runs.every(r=>r.passed),"Incomplete browser evidence");
})().catch(e=>{console.error(String(e));process.exitCode=1;});
