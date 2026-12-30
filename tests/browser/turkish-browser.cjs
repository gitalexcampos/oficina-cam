// Offline Turkish UI regression. Pass a portable build directory, as in language-browser.cjs.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
async function probe(page) {
 const by=id=>page.locator('#'+id), errors=[];
 page.setDefaultTimeout(15000);
 page.on('pageerror',err=>errors.push(err.message));
 await by('startup-language').selectOption('tr');
 await by('startup-continue').click();
 await by('cam-startup').waitFor({state:'hidden'});
 const check=async(id,label)=>assert.ok((await by(id).textContent()).includes(label),id+' mismatch: '+await by(id).textContent());
 for(const id of ['tree-model','filename','viewtitle'])await check(id,'Örnek yüzey');
 await check('tree-setup','Kütük ve parça yönü');
 await check('post-retract-method','Operasyonun güvenli yüksekliği');
 assert.doesNotMatch(await by('post-retract-method').textContent(),/Clearance Height/);
 assert.equal(await page.locator('.export-panel .eyebrow').first().textContent(),'POST İŞLEMCİ');
 const contour=page.locator('.ribbon button[data-cam-help="profile2d"]').first();
 assert.match(await contour.textContent(),/2B Kontur/);
 await by('tree-setup').click();
 await by('tab-stock').click();
 await by('assembly-mode').selectOption('fixed');
 await page.locator('button[data-instance]').first().waitFor();
 assert.match(await page.locator('button[data-instance]').first().textContent(),/Örnek yüzey/);
 assert.equal(await by('asm-name').inputValue(),'Örnek yüzey');
 await by('assembly-mode').selectOption('margins');
 await contour.click();
 await check('limitTopRef','Kütüğün üstü');
 await check('limitBottomRef','Kütüğün altı');
 await by('tree-setup').click();
 assert.equal(await by('operation-confirm').isVisible(),false,'opening a contour alone must not create an edit');
 await contour.click();
 const number=by('tool-number');
 await number.fill((await number.inputValue())==='2'?'3':'2');
 await by('tree-setup').click();
 await by('operation-confirm-save').click();
 await page.locator('.operation-node').first().waitFor();
 const row=page.locator('.operation-node').first();
 assert.match(await row.textContent(),/2B Kontur/);
 assert.doesNotMatch(await row.textContent(),/Contorno 2D/);
 await row.click();
 const name=by('operation-name'),shown=()=>name.evaluate(n=>Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(n));
 assert.equal(await shown(),'2B Kontur');
 assert.equal(await name.evaluate(n=>n.value),'Contorno 2D');
 const change=async(lang)=>by('app-language').evaluate((n,v)=>{n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));},lang);
 await change('pt');
 assert.equal(await shown(),'Contorno 2D');
 await change('tr');
 assert.equal(await shown(),'2B Kontur');
 await name.evaluate(n=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(n,'Contorno 2D · müşteri');n.dispatchEvent(new Event('input',{bubbles:true}));});
 await change('en');await change('tr');
 assert.equal(await name.inputValue(),'Contorno 2D · müşteri');
 assert.deepEqual(errors,[]);
 console.log('PASS tr / sample model, fixed-stock tree, operation limits, post, clearance, contour edit, language switch and custom name');
}
module.exports=probe;
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1600,height:950},offline:true});
 await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
 await probe(page);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
