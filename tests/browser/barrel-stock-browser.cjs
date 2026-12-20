// Offline: node tests/browser/barrel-stock-browser.cjs <portable-dir>
// Feed a single lateral sweep to the simulator. It is a section gauge, not
// a planned machining operation. Never export this diagnostic as NC.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const dir=path.resolve(process.argv[2]),html=pathToFileURL(path.join(dir,'Oficina-CAM.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(html);await page.locator('#startup-continue').click();
  for(const backend of ['webgl','canvas']){
   const {widths,volume,image}=await page.evaluate(backend=>{
    const p={tool:'barrel',operation:'parallel',diameter:10,cornerRadius:2,barrelRadius:50,tipDiameter:4,flute:21,
     shankDiameter:10,reach:34,safe:6,top:0,depth:18,marginX:0,marginY:0,bottomMargin:0,feed:600,plunge:120,
     direction:'x',resolution:.2,step:.4,rpm:9000};
    const run=new Simulation({p,modelSize:[28,16,22],paths:[[[14,-6,-18],[14,22,-18]]]},{quality:'finish'});
    const canvas=document.createElement('canvas'),width=canvas.width=1200,height=canvas.height=960;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),style={material:'oak',lighting:'raking',lightAngle:-1.2};
    const project=([x,y,z])=>[40+40*x,40-40*z,-y];
    function drawSection(){
     ctx.clearRect(0,0,width,height);
     if(backend==='canvas')drawUndercutCanvas(ctx,run.stock,project,width,height,style);
     else if(!stockRenderer.draw(ctx,run.stock,project,width,height,style))throw Error('WebGL failed');
    }
    const opening=z=>{
     const row=ctx.getImageData(0,Math.round(40-40*z),width,1).data;
     let left=width/2,right=left;
     while(left>=0&&row[4*left+3]<128)left--;
     while(right<width&&row[4*right+3]<128)right++;
     return Math.max(0,right-left-1)/40;
    };
    drawSection();
    if(opening(-6.25)!==0)throw Error('Uncut stock is open');
    if(!run.advance(run.plan.duration,100,Infinity))throw Error('Playback incomplete');
    drawSection();
    const widths=[-.5,-6.25,-13,-17.5,-19].map(opening),volume=run.stock.removed;
    ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#18212b';ctx.fillRect(0,0,width,height);
    const image=canvas.toDataURL('image/png').split(',')[1];
    run.reset();drawSection();
    if(opening(-6.25)!==0)throw Error('A hidden band survived reset');
    return {widths,volume,image};
   },backend);
   fs.writeFileSync(path.join(dir,'barril-'+backend+'.png'),Buffer.from(image,'base64'));
   // Each side can deviate by half a grid cell plus a pixel at the edge.
   const peak=2+Math.sqrt(95),join=2*(1-Math.sqrt(95)/48),tol=backend==='webgl'?.10:.20;
   const diameter=z=>z<0?0:z<join?4+2*Math.sqrt(z*(4-z)):2*(Math.sqrt(2500-(z-peak)**2)-45);
   // Each pixel is sampled half a pixel below its top edge.
   const expected=[17.5,11.75,5,.5,-1].map(h=>diameter(h-.5/40));
   // Integrate horizontal slices of the reference section independently
   // of the simulator's vertical columns. The block is 16 mm deep in Y.
   let reference=0;
   for(let i=0;i<18000;i++)reference+=diameter((i+.5)/1000)*16/1000;
   console.log(backend,{widths,expected,volume,reference});
   assert.ok(Math.abs(volume/reference-1)<.001,'swept volume in '+backend);
   widths.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<tol,'section '+i+' in '+backend));
   assert.ok(widths[1]>widths[0]+.5);
  }
  assert.deepEqual(errors,[]);
 }finally{
  await page.close({runBeforeUnload:false}).catch(()=>{});
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
