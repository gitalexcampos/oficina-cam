// Save an actual egui document before opening it in a separate page. No fixture
// bytes are substituted for a missing download or an unavailable recovery.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join,resolve} = require('node:path');
const {checkAdd} = require('./add-check.cjs');
const {checkSave} = require('./save-check.cjs');
const referenceRoot = resolve(__dirname,'../../artifacts/131');

function saveAssets() {
 const assets={'/save-host.js':['text/javascript',fs.readFileSync(join(__dirname,'save-host.js'))]};
 for (const name of ['projects/project-writer','projects/project-persistence','projects/recovery-index',
  'projects/project-compression','desktop/desktop','i18n/browser-language']) {
  assets['/src/'+name+'.js']=['text/javascript',fs.readFileSync(resolve(__dirname,'../../src',name+'.js'))];
 }
 return assets;
}

async function saveDocument({context,start,origin,test,row,put,hash,dir,build}) {
 const {run,route,backend,oracle}=test, {mode,touch}=run;
 const folder=join(dir,'save-web',mode);
 // The shared PNG capture helpers only receive an exclusively created, empty directory.
 fs.mkdirSync(folder);
 const write=(name,data)=>fs.writeFileSync(join(folder,name),data,{flag:'wx'});
 const source=fs.readFileSync(join(referenceRoot,'save-dock/report.json'));
 assert.equal(hash(source),'a013457f514f3623944280dc37af294b8c2776fd2a99d202d5040d11c50f749c');
 const fixture=JSON.parse(source).fixtures[mode];
 assert.equal(hash(oracle),fixture.draft);
 const page=await context.newPage();
 page.setDefaultTimeout(12000);
 page.on('pageerror',error=>row.errors.push(error.name));
 page.on('filechooser',()=>row.errors.push('unexpected picker on save'));
 const rejectDownload=d=>{row.errors.push('unexpected download before save');void d.cancel();};
 page.on('download',rejectDownload);
 await page.goto(origin);
 await page.evaluate(start,{touch,absent:route==='absent',saving:true});
 const state=()=>page.evaluate(()=>window.command131.state());
 const wait=suffix=>page.waitForFunction(s=>window.command131.state().endsWith(s),suffix);
 const click=([x,y,w,h])=>touch?page.touchscreen.tap(x+w/2,y+h/2):page.mouse.click(x+w/2,y+h/2);
 await wait('4|2|None|idle');
 assert.equal((await state()).split('|')[0],backend);
 assert.deepEqual(await page.evaluate(()=>[navigator.onLine,typeof showSaveFilePicker,innerWidth,innerHeight,devicePixelRatio]),
  [false,'undefined',...fixture.size,1]);
 const snap=async name=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const image=await page.screenshot();
  write(name+'.png',image);
  return hash(image);
 };
 await click(fixture.editor);
 await page.waitForFunction(()=>window.command131.state().includes('|Some(0)|'));
 await page.keyboard.press('Control+a');
 await page.keyboard.type('6,5',{delay:42});
 await page.keyboard.press('Tab');
 await wait('|6.5|2|Some(1)|idle');
 assert.equal(await page.evaluate(()=>window.command131.output().length),0);
 const edited=await snap('edited');
 await click(fixture.button);
 await wait('|ok');
 const calculated=await snap('calculated');
 const preview=Buffer.from(await page.evaluate(()=>Array.from(window.command131.output())));
 assert.ok(preview.equals(oracle),'recalculated preview on save');
 const added=await checkAdd({page,mode,scenario:'ready',click,outputDir:folder,backend:route,
  previewHash:fixture.draft,status:true,measure:true});
 assert.deepEqual(row.errors,[]);
 let bytes;
 page.off('download',rejectDownload);
 const proof=await checkSave({page,mode,click,folder,route,origin,referenceRoot,onDownload(data){
  assert.equal(bytes,undefined);
  assert.ok(Buffer.isBuffer(data) && data.length>0);
  bytes=data;
  put(mode+'-saved.web.ofcam',bytes);
 }});
 // checkSave has closed the producer tab and reopened IndexedDB in the same
 // isolated browser context. Its metadata checks keep slot IDs in memory only.
 assert.deepEqual(row.errors,[]);
 assert.ok(bytes && bytes.equals(test.files.copy),'download differs from the sealed project');
 const digest=hash(bytes);
 assert.equal(proof.download.hash,digest);
 assert.equal(proof.reopened.hash,digest);
 assert.equal(proof.reopened.bytes,bytes.length);
 assert.equal(proof.reopened.name,proof.download.suggested);
 assert.equal(proof.reopened.id,1);
 const evidence=JSON.stringify({mode,route,backend,build,edited,calculated,preview:hash(preview),added,proof},null,2)+'\n';
 write('report.json',evidence);
 row.save={hash:digest,recovery:proof.reopened.hash,filename:proof.download.suggested,bytes:bytes.length,
  backend,build,report:hash(evidence),preview:hash(preview),addPixelsMatch:added.visualMatch};
 return bytes;
}

module.exports={saveAssets,saveDocument};
