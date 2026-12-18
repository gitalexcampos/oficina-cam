const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
// Run with a portable build, an evidence directory and optionally "custom".
const folder=path.resolve(process.argv[2]||'../rotary-local');
const d=path.resolve(process.argv[3]||'../rotary-limits-evidence');
const run=process.argv[4]||'plain',key='cabo-'+run;
assert(['custom','plain'].includes(run));
fs.mkdirSync(d,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.on('pageerror',e=>console.log('error',e.message,e.stack?.slice(0,200)));
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),shot=n=>page.screenshot({path:path.join(d,key+'-'+n+'.png')});
 const ui=async()=>console.log(await page.evaluate(()=>[$('calculation-status').textContent,$('status').textContent,operation,model.size,rotary?.config]));
 try{
 await page.goto(pathToFileURL(path.join(folder,'Oficina-CAM.html')).href);
 await click('startup-continue');await page.evaluate(()=>setLanguage('pt',{persist:false}));
 await click('ribbon-four-axis');await click('workbench-indexed');
 const stock=$('rotary-settings');await stock.waitFor({state:'visible'});await click('rotary-apply');

 page.setDefaultTimeout(26000);
 for(const [k,id] of ['adaptive3d','parallel'].entries()){
 await page.locator('.ribbon [data-cam-help="'+id+'"]').first().click();
 await page.locator('[data-page="heights"]:visible').first().click();
 const params=await page.evaluate(()=>{const p=readParameters();return [p.rotaryAngle,p.rotarySides,p.safe,p.tool,p.diameter,p.limitBottomRef,p.limitBottomOffset,p.flute,p.reach,resolveMachiningLimits(model.size,p)]});
 console.log('settings',params);assert.equal(params[1].left,22);assert.equal(params[1].right,22);
 if(run==='custom'){await $('rotary-side-left').fill('27');await $('rotary-side-right').fill('25');await $('safe').fill('38');}
 await shot(id+'-Alturas');await page.locator('[data-page="area"]:visible').first().click();
 await $('rotary-multiple').check();
 for(const value of [0,90,180,270])if(value!==params[0])await page.locator('#rotary-position [data-a="'+value+'"]').click();
 console.log('started',id);await click('generate');await page.waitForFunction(()=>!worker&&!$('generate').disabled,null,{timeout:500000});
 await ui();await shot(id+'-Calculado');assert(await page.evaluate(()=>!!result));
 await click('save-operation');assert.equal(await page.evaluate(()=>entries.length),4*(k+1));
 fs.writeFileSync(d+'/'+key+'.ofcam',await page.evaluate(()=>serializeProject(captureProjectState())));
 }
 const plan=await page.evaluate(()=>{
 const seq=exportTarget().rotaryNC,rows=[];
 for(const {angle,program} of seq.groups){
 for(const {result:r} of program.operations){
 if(r.p.diameter!==4)throw Error('Expected D4');
 const [ox,,oz]=r.origin.position;const band={angle,op:r.p.operation,left:Infinity,right:-Infinity,low:Infinity,sides:r.p.rotarySides,count:r.paths.length,hardware:r.rotaryExclusion};
 for(const move of simulationMotionSegments(r)){
 if(move.kind==='rapid'||move.kind==='dwell')continue;
 for(const p of [move.a,move.b]){band.left=Math.min(band.left,p[0]-ox-r.p.diameter/2);band.right=Math.max(band.right,p[0]-ox+r.p.diameter/2);band.low=Math.min(band.low,p[2]-oz)}
 }
 rows.push(band);
 }}
 // Independently read absolute G54 positions in the default Mach3 file.
 let h=0,lines=0,operation=-1,x=NaN;
 for(const line of exportLines(exportTarget())){
  lines++;
  for(const c of line)h=(Math.imul(h,31)+c.charCodeAt(0))|0;
  if(line.startsWith('(OP ')){operation++;x=NaN;}
  if(line.startsWith('('))continue;
  const zWord=line.match(/\bZ(-?[.\d]+)/),xWord=line.match(/\bX(-?[.\d]+)/);
  if(zWord&&Number(zWord[1])<0)throw Error(line);
  if(xWord)x=Number(xWord[1]);
  if(!/^G0?[123]\s/.test(line)||/\bA/.test(line))continue;
  const {sides}=rows[operation];
  // Both the rougher and the ball end mill in this example are D4.
  if(!Number.isFinite(x)||x-2<-62+sides.left||x+2>62-sides.right)throw Error(line);
 }
 if(operation!==7)throw Error('Expected all eight operations');
 return {rows,lines,h,safe:seq.safeZ}
 });
 fs.writeFileSync(d+'/'+key+'.json',JSON.stringify(plan,null,2));console.log('program',plan.lines,plan.safe,plan.rows.map(v=>[v.angle,v.left,v.right,v.low]));
 assert.equal(plan.rows.length,8);
 for(const b of plan.rows)assert(b.low>=-1e-7&&b.left>=-62+b.sides.left-1e-7&&b.right<=62-b.sides.right+1e-7);
 await page.locator('.ribbon [data-panel=simulation]').first().click();
 await $('sim-material').selectOption('oak');
 const out=await page.evaluate(()=>{
 const progress=[],s=sim.stock,initial=s.cells.slice(),nx=s.nx;
 const check=()=>{
 let changed=0,missing=0;const [L,R]=[entries[0].result.p.rotarySides.left,entries[0].result.p.rotarySides.right];
 const columns=new Int32Array(nx);
 for(let i=0;i<s.cells.length;i++){
 const j=i%nx;columns[j]+=s.cells[i];
 if(s.cells[i]!==initial[i]){const x=s.x0+(j+.5)*s.dx;if(x<s.x0+L||x>-s.x0-R)changed++;else missing++}
 }
 let blocked=0;
 for(let j=0;j<nx;j++)if(!s.cells[(Math.floor(s.nz/2)*s.ny+Math.floor(s.ny/2))*nx+j])blocked++;
 return {angle:sim.angle,index:sim.groupIndex,removed:s.removed,changed,missing,minArea:Math.min(...columns),blocked}
 };
 let prev=-1,n=0;
 while(sim.time<sim.plan.duration-1e-6&&!sim.safety.paused&&n++<5000){
 sim.advance(sim.plan.duration,3500,120);
 if(prev!==sim.groupIndex){progress.push(check());prev=sim.groupIndex}
 }
 progress.push(check());
 simTarget=sim.time;simPlaying=false;updateSimulationUI();yaw=-.15;pitch=.58;roll=0;zoom=1.12;draw();
 return {progress,time:sim.time,duration:sim.plan.duration,paused:sim.safety.paused,hit:$('sim-alert-hit').innerText}
 });
 console.log('simulation',JSON.stringify(out));fs.writeFileSync(d+'/'+key+'-sim.json',JSON.stringify(out,null,2));await shot('Simulacao');
 assert(!out.paused&&out.time>=out.duration-.0001&&out.progress.at(-1).removed>0);assert(out.progress.every(row=>row.changed===0&&row.blocked===0));
 const cold=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
 await cold.goto(pathToFileURL(path.join(folder,'Oficina-CAM.html')).href);
 await cold.locator('#startup-language').selectOption('pt');
 await cold.locator('#startup-continue').click();
 const reload=await cold.evaluate(async raw=>{
  const loaded=await openProjectFile(new File([raw],'Cabo.ofcam'));if(!loaded.ok)throw Error(loaded.message);
  await recalculateProgram();
  if(entries.some(e=>!e.result))throw Error(entries.map(e=>e.staleReason).join(' '));
  let h=0,lines=0;for(const line of exportLines(exportTarget())){lines++;for(const c of line)h=(Math.imul(h,31)+c.charCodeAt(0))|0}
  return {h,lines,side:entries.at(-1).result.p.rotarySides};
 },fs.readFileSync(d+'/'+key+'.ofcam','utf8'));
 console.log('reload',reload);assert(reload.lines===plan.lines&&plan.h===reload.h);assert.deepEqual(reload.side,plan.rows.at(-1).sides);
 await cold.locator('#recalc-dialog-close').click();await cold.evaluate(()=>editOperation(entries[0].id,true));
 await cold.locator('[data-page="heights"]:visible').first().click();assert.equal(Number(await cold.locator('#rotary-side-left').inputValue()),plan.rows[0].sides.left);
 console.log('PASS: 8 cuts protected at all angles and identical NC on restore');
 }catch(e){await ui();await shot('erro');throw e;}finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,560));process.exitCode=1});
