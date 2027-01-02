// @ts-check
// Abre o aplicativo antigo congelado e registra, por estado, a captura e as medidas de cada elemento visível.
// Uso: node tests/parity/tela/reference.cjs <Oficina-CAM.html> <pasta de saída> [largura] [altura] [idioma] [touch]
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const app=resolve(process.argv[2]);
const out=resolve(process.argv[3]);
const width=Number(process.argv[4]||1440);
const height=Number(process.argv[5]||900);
const language=process.argv[6]||'pt';
// Com toque o app antigo passa ao formato tablet e os comandos ficam em menus.
const touch=process.argv[7]==='touch';
fs.mkdirSync(out,{recursive:true});

function measure(){
 const rows=[];
 const round=n=>Math.round(n*100)/100;
 for(const el of document.body.querySelectorAll('*')){
  if(!el.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue;
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  const s=getComputedStyle(el);
  const text=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue.trim()).filter(Boolean).join(' ');
  const border=['Top','Right','Bottom','Left'].map(k=>parseFloat(s['border'+k+'Width'])?s['border'+k+'Width']+' '+s['border'+k+'Color']:'-');
  const plain=!text&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&border.every(b=>b==='-')&&!/^(INPUT|SELECT|BUTTON|CANVAS|svg)$/.test(el.tagName);
  if(plain||el.closest('svg')&&el.tagName!=='svg')continue;
  const name=el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(typeof el.className==='string'&&el.className?'.'+el.className.trim().replace(/\s+/g,'.'):'');
  rows.push([name,[r.x,r.y,r.width,r.height].map(round).join(','),JSON.stringify(text.slice(0,90)),
   s.fontSize+'/'+s.fontWeight+(s.letterSpacing==='normal'?'':'/'+s.letterSpacing),s.color,'bg '+s.backgroundColor,
   new Set(border).size===1?border[0]:border.join(' | '),'r'+s.borderRadius,s.opacity==='1'?'':'op'+s.opacity,
   'value' in el?JSON.stringify(el.value):'',el.disabled?'disabled':'',el.title?'title='+JSON.stringify(el.title.slice(0,80)):''].filter(Boolean).join(' ; '));
 }
 return rows.join('\n')+'\n';
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,offline:true,serviceWorkers:'block'});
  await context.route(/^https?:/i,r=>r.abort());
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  const shot=async name=>{
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await page.waitForTimeout(150);
   await page.screenshot({path:join(out,name+'.png'),animations:'disabled'});
   fs.writeFileSync(join(out,name+'.txt'),await page.evaluate(measure));
   console.log(name);
  };
  await page.goto(pathToFileURL(app).href);
  await page.locator('#startup-continue').waitFor();
  await shot('00-inicio');
  await page.locator('#startup-continue').click();
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(language!=='pt')await page.locator('#app-language').selectOption(language);
  await shot('01-exemplo');
  if(language!=='pt')return;
  if(touch){
   await page.locator('.touch-project').click();
   await shot('01b-arvore');
   await page.locator('.touch-collapse').click();
   for(const [menu,name] of [['.touch-ops','01c-operacoes'],['.touch-sim','01d-simular'],['.touch-more','01e-mais']]){
    await page.locator(menu+'>.touch-trigger').click();
    await shot(name);
    await page.keyboard.press('Escape');
   }
   await page.locator('.ribbon .touch-edit').click();
   await shot('01f-atalhos');
   await page.locator('.touch-edit-done').click();
   await page.locator('.touch-ops>.touch-trigger').click();
  }
  await page.locator('#workbench-operations [data-cam-help="face"]').click();
  await shot('02-aberta');
  const tabs=await page.locator('.inspector-tabs [role=tab]').evaluateAll(list=>list.map(t=>t.id));
  console.log(tabs.join(' '));
  for(const id of tabs){
   await page.locator('#'+id).click();
   await shot('03-'+id);
  }
  await page.locator('#tab-tool').click();
  await page.locator('#diameter').fill('6.5');
  await page.keyboard.press('Tab');
  await page.locator('#generate').click();
  await page.waitForFunction('!!result');
  await shot('04-calculada');
  await page.locator('#save-operation').click();
  await page.locator('.program-row[data-state=ready]').waitFor({state:'attached'});
  await shot('05-adicionada');
  if(touch){
   await page.locator('.touch-project').click();
   await shot('06-arvore-operacao');
   await page.locator('#tree-operations-heading, .project-tree .program-actions').last().scrollIntoViewIfNeeded();
   await page.locator('.project-tree .tree-scroll').evaluate(e=>{e.scrollTop=e.scrollHeight;});
   await shot('07-arvore-fim');
  }
 }finally{
  await browser.close();
 }
})().catch(e=>{
 console.error(e);
 process.exitCode=1;
});
