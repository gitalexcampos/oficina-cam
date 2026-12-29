const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({locale:'en-US',viewport:{width:1500,height:960}}),out=path.resolve(process.argv[2]),fixture=n=>path.join(__dirname,'../fixtures/vectors',n),$=id=>page.locator('#'+id),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?'SVG':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 async function select(name){const c=page.waitForEvent('filechooser');await $('ribbon-model').click();await (await c).setFiles(fixture(name));}
 try{
 await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
 assert.equal(await $('startup-language').inputValue(),'en');await $('startup-language').selectOption('pt');await $('startup-continue').click();
 await select('Letra-O.svg');await $('svg-size').waitFor();assert.match(await $('svg-size').textContent(),/20 × 20 mm/);
 await $('svg-accept').click();await page.waitForFunction(()=>model.dxf?.sourceFormat==='svg');
 assert.deepEqual(await page.evaluate(()=>[model.size.map(n=>Number(n.toFixed(6))),vcarveRegions(model.dxf,[0])[0].holes.length]),[[20,20,3],1]);
 const state=await page.evaluate(()=>[projectRevision,activeProjectTabId]);await select('Tracos-abertos.svg');await $('svg-length').fill('72');assert.ok(await $('svg-accept').isDisabled());
 await $('svg-cancel').click();assert.deepEqual(await page.evaluate(()=>[projectRevision,activeProjectTabId]),state);
 const checks=await page.evaluate(()=>{
  const wrap=s=>'<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="40mm" viewBox="0 0 40 40">'+s+'</svg>';
  const read=s=>prepareDXFDrawing(readSVG(wrap(s)),{unit:'mm',thickness:3,name:'test.svg'});
  const rings='<path d="M0 0h30v30H0z M5 5h20v20H5z" ';
  const none=read(rings+'fill-rule="nonzero"/>'),even=read(rings+'fill-rule="evenodd"/>');
  const shapes=read('<ellipse cx="5" cy="4" rx="4" ry="2"/><polygon points="12,0 15,0 13,2"/><rect x="22" y="2" width="4" height="3" rx=".5"/>');
  const report=readSVG(wrap('<image href="https://example.invalid/x.png"/><text>abc</text><use href="#a"/><circle cx="2" cy="2" r="2"/>')).warnings;
  const transparent=read('<path fill="transparent" d="M2 2h10v10z"/>');if(vcarveTopology(transparent).length)throw Error('transparent fill');
  const cropped=readSVG(wrap('<line x1="-1" x2="2"/>'));if(!cropped.warnings.some(w=>w.includes('fora da página')))throw Error('viewport');
  const rejected=['<script/>','<foreignObject/>','<path onclick="x" d="M0 0L1 1"/>',
   '<style>path{fill:red}</style>','<defs><style>path{fill:none}</style></defs>','<defs><g onload="run()"/></defs>',
   '<ScRiPt/>','<FOREIGNObject/>','<g ONLOAD="run()"/>','<STYLE/>'];
  let blocked=0;
  for(const shape of rejected){
   try{read(shape);}catch{blocked++;}
  }
  try{readSVG(Uint8Array.of(0xc3,0x28).buffer);}catch{blocked++;}
  return [vcarveRegions(none,[0])[0].holes.length,vcarveRegions(even,[0])[0].holes.length,dxfPaths(shapes).map(p=>p.kind),report.length,blocked];
 });assert.deepEqual(checks,[0,1,['closed','closed','closed'],3,11]);
 const holes=await page.evaluate(()=>{
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="40mm" viewBox="0 0 60 40">'+
   '<rect width="60" height="40"/><circle cx="20" cy="10" r="3.4"/>'+
   '<g transform="translate(44 24) rotate(35) scale(-2 2)"><circle r="1.7"/></g>'+
   '<circle transform="translate(40 8) scale(1.25 1)" r="3.4"/><circle transform="translate(25 22) skewX(25)" r="3.4"/>'+
   '<circle transform="translate(9 8) scale(1.0000000001 1)" r="3.4"/></svg>';
  const drawing=dxfStockModel(prepareDXFDrawing(readSVG(svg),{unit:'mm',thickness:12,name:'holes.svg'}));
  const paths=dxfPaths(drawing.dxf),circles=paths.filter(x=>x.circle);
  const drillHoles=circles.map(path=>drillHoleFromProfile('dxf',path));
  const bore={operation:'bore',tool:'flat',drillHoles,areaMode:'stock',boreMode:'helical',boreDiameter:0,pilotDiameter:0,
   diameter:4,flute:12,reach:16,depth:1,step:1,allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',
   radialCorrection:0,finishPasses:0,safe:5,top:0,feed:800,plunge:300,rpm:10000,resolution:.5,limitBottomRef:'custom',limitBottomOffset:-8};
  const thread={...bore,...threadToolDefaults,operation:'thread',threadSide:'internal',threadHand:'right',threadStarts:1,threadPasses:2,
   threadDiameter:8,threadPitch:1.25,pilotDiameter:6.8,blankConfirmed:true,holeClearance:.5,threadStandard:'iso',threadSize:'M8x1.25'};
  const operations=[bore,thread].map((parameters,i)=>({id:i+1,name:parameters.operation,toolNumber:i+1,parameters}));
  const state={name:'SVG holes',modelName:'holes.svg',originalModel:drawing,rotation:[0,0,0],setup:{},draft:{parameters:bore,toolNumber:1},operations,tools:[]};
  const reopened=parseProject(serializeProject(state));
  const motion=reopened.operations.map(({parameters},i)=>{
   const result=generate(reopened.originalModel,parameters);
   if(gcode(result)!==gcode(generate(drawing,operations[i].parameters)))throw Error('SVG toolpath changed on reopen');
   return result.holeMilling.holes;
  });
  const fixed=v=>Number(v.toFixed(8));
  return [reopened.originalModel.dxf.sourceFormat,paths.map(p=>!!p.circle),drillHoles.map(h=>[h.profileId,...h.xy.map(fixed),fixed(h.radius)]),motion];
 });
 assert.deepEqual(holes,['svg',[false,true,true,false,false,false],[[4,20,30,3.4],[6,44,16,3.4]],[2,2]]);
 console.log('PASS SVG hole milling and thread milling: exact transformed circles, ellipse rejection and identical NC after save/reopen.');
 await select('Tracos-abertos.svg');await $('svg-length').fill('72');await $('svg-confirm').check();await $('svg-accept').click();
 await page.waitForFunction(()=>model.dxf?.name==='Tracos-abertos.svg');
 assert.deepEqual(await page.evaluate(()=>dxfPaths(model.dxf).map(p=>p.kind)),['open','open','open']);
 assert.ok(Math.abs(await page.evaluate(()=>Math.max(...model.size.slice(0,2)))-72)<.01);
 const check=await page.evaluate(()=>{
  const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',tool:'vbit',depth:.4,areaMode:'dxf-profile',dxfProfileIds:dxfPaths(model.dxf).map(p=>p.id),top:0,marginX:0,marginY:0,safe:5,allowance:0};
  const r=generate(model,p),plan=motionPlan(r);return [gcode(r),r.paths.length,plan.segments.filter(s=>s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1])).every(s=>Math.min(s.a[2],s.b[2])===5),r.paths.every(row=>row[0][0]!==row.at(-1)[0]||row[0][1]!==row.at(-1)[1])];
 });const nc=check.shift();assert.match(nc,/G0 Z5\.000/);assert.match(nc,/Z-0\.400/);fs.writeFileSync(path.join(out,'Tracos-abertos-Mach3.nc'),nc);assert.deepEqual(check,[3,true,true]);assert.deepEqual(errors,[]);console.log('PASS SVG: unified picker, transformed evenodd O, nonzero fill, primitives, curves and arcs, scale confirmation, safe content, warnings, cancel, open Trace with safe rapids.');
 }catch(e){console.error(await page.locator('#status').textContent());throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
