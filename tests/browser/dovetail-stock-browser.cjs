// Offline: node tests/browser/dovetail-stock-browser.cjs <portable-dir> <output-dir> [before|after|wide|canvas]
// The front of the through slot is visible at yaw=pitch=0, looking along +Y.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const html=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
const dir=path.resolve(process.argv[3]),tag=process.argv[4]||'after';
assert.ok(['before','after','wide','canvas'].includes(tag));
const wide=tag==='wide',width=wide?164.46:42,length=wide?125.11:40,height=wide?10:13,depth=8;
const cut={id:'dovetail-demo',name:'Rabo de andorinha 12 mm',toolNumber:42,tool:'dovetail',
 diameter:12,dovetailAngle:14,neckDiameter:6,neckLength:4,flute:8,shankDiameter:8,reach:25,
 flutes:2,feed:600,plunge:150,rpm:12000,notes:''};
async function example(){
 const {serializeProject}=await import('../../src/projects/project.js');
 const {modelContourLines}=await import('../../src/cam/2d/model-lines.js');
 const top=[[0,0,0],[width,0,0],[width,length,0],[0,length,0]],v=[...top,...top.map(([x,y])=>[x,y,-height])];
 const sides=[[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]];
 const originalModel={size:[width,length,height],triangles:sides.flatMap(([a,b,c,d])=>[[...v[a],...v[b],...v[c]],[...v[a],...v[c],...v[d]]])};
 const line=modelContourLines(originalModel).find(l=>l.a[0]===0&&l.b[0]===0&&l.a[2]===0&&l.b[2]===0);
 assert.deepEqual(line.a,top[0]);assert.deepEqual(line.b,top[3]);
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const parameters={...setup,...cut,operation:'profile2d',direction:'x',resolution:.1,safe:6,allowance:0,step:1,depth,
  areaMode:'model-lines',profileLines:[line],profileLineSide:'right',profileOffsetEnabled:true,profileOffset:width/2-cut.diameter/2,
  profilePassMode:'single',limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-depth};
 const entry={name:'Contorno 2D · Rabo de andorinha',toolNumber:cut.toolNumber,parameters};
 return serializeProject({name:'Rabo de andorinha · simulação',modelName:'Bloco.stl',originalModel,rotation:[0,0,0],setup,
  draft:entry,operations:[{id:1,...entry,selected:true}],tools:[cut]});
}
(async()=>{
 fs.mkdirSync(dir,{recursive:true});
 const data=await example();
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:[tag==='canvas'?'--disable-webgl':'--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1800,height:1000},reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,480));});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 try{
  await page.goto(html);await click('startup-continue');await page.evaluate(()=>setLanguage('pt'));
  const loaded=await page.evaluate(raw=>openProjectFile(new File([raw],'Rabo-de-andorinha.ofcam')),data);
  assert.ok(loaded.ok,loaded.message);
  await page.evaluate(()=>recalculateProgram());
  const paths=await page.evaluate(()=>entries[0]?.result?.paths);
  assert.ok(paths?.length,await $('status').textContent());
  assert.equal(paths.length,1);
  assert.ok(paths[0].every(q=>Math.abs(q[0]-width/2)<1e-8&&q[2]===-depth));
  const program=()=>page.evaluate(()=>[...exportLines(exportTarget())].join('\n'));
  const original=await program();
  console.log('NC checksum',require('node:crypto').createHash('sha256').update(original).digest('hex'));
  await click('recalc-dialog-close');
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  await $('sim-quality').selectOption(wide?'standard':'finish');
  await $('sim-material').selectOption('oak');
  const lighting=page.locator('details').filter({has:$('sim-show-tool')}).last().locator('summary').first();
  if(!await $('sim-show-tool').isVisible())await lighting.click();
  await $('sim-show-tool').uncheck();
  const finish=async()=>{
   await click('sim-end');
   await page.waitForFunction(()=>sim&&Math.abs(sim.time-sim.plan.duration)<1e-7);
   return page.evaluate(()=>sim.stock.removed);
  };
  const removed=await finish();
  const gpu=await page.evaluate(()=>stockRenderer.getStats().draws>0);
  assert.equal(gpu,tag!=='canvas','exercise the requested rendering backend');
  const expected=length*depth*(cut.diameter-depth*Math.tan(cut.dovetailAngle*Math.PI/180));
  console.log({paths:JSON.stringify(paths),removed,expected});
  for(const [view,y,p] of [['front',0,0],['oblique',-.21,.28]]){
   await page.evaluate(([a,b,magnification])=>{
    document.getElementById('showlimits').checked=false;
    yaw=a;pitch=b;roll=0;panX=panY=0;zoom=magnification;draw();
   },[y,p,wide&&view==='front'?3.4:1.03]);
   await $('view').screenshot({path:path.join(dir,tag+'-'+view+'.png')});
   if(view==='front'){
    // Measure the rendered opening, not just the internal volume. At this
    // angle the through slot reveals the dark background between both lips.
    const levels=[.5,depth/2,depth-.5];
    const widths=await page.evaluate(({levels,width})=>{
     const ratio=ctx.canvas.width/W,pixelsPerMM=cameraFrame.scale*ratio;
     return levels.map(level=>{
      const [cx,cy]=faceProjection([width/2,0,-level]);
      const row=ctx.getImageData(0,Math.round(cy*ratio),ctx.canvas.width,1).data;
      const edge=dir=>{
       let x=Math.round(cx*ratio);
       while(x>=0&&x<row.length/4&&row[4*x]-row[4*x+2]<25)x+=dir;
       return x;
      };
      return (edge(1)-edge(-1)-1)/pixelsPerMM;
     });
    },{levels,width});
    console.log('Front opening in mm',widths);
    for(const [i,level] of levels.entries()){
     const z=tag==='before'?0:level,nominal=cut.diameter-2*(depth-z)*Math.tan(cut.dovetailAngle*Math.PI/180);
     assert.ok(Math.abs(widths[i]-nominal)<.2,'unexpected rendered width at '+level+' mm');
    }
   }
  }
  await click('sim-reset');
  assert.equal(await page.evaluate(()=>sim.stock.removed),0);
  assert.equal(await finish(),removed);
  assert.equal(await program(),original,'simulating and restarting must preserve NC output');
  assert.deepEqual(errors,[]);
  if(tag!=='before')assert.ok(Math.abs(removed-expected)<expected*.015,'volume must include material beneath both lips');
  fs.writeFileSync(path.join(dir,wide?'Rabo-de-andorinha-164mm.ofcam':'Rabo-de-andorinha.ofcam'),data);
 }catch(error){
  console.error(await $('status').textContent().catch(()=>''),errors);
  throw error;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
