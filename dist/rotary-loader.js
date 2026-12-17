// No rotary code, styles or workers run until a rotary project needs them.
// The web build substitutes a content fingerprint. Desktop assets are local.
export const ROTARY_ASSETS=['rotary.js','rotary-geometry.js','rotary-nc.js','rotary-volume.js','rotary-simulation.js','rotary-renderer.js','rotary-machine.js','rotary-hardware.js','rotary-collisions.js','rotary-guards.js','rotary-text.js','rotary-trace.js','rotary-trace-plan.js','rotary-trace-simulation.js','rotary.css'];
let pending,attempt=0;
async function openRotary(){
 const payload=document.getElementById('portable-rotary');
 const embedded=payload&&JSON.parse(payload.textContent);
 const revision='__ROTARY_REVISION__';
 const retry=attempt++;
 const local=name=>{
  const url=new URL(name,document.baseURI);
  if(!revision.startsWith('__'))url.searchParams.set('v',revision);
  // A failed dynamic import may be cached by the browser's module map.
  if(retry)url.searchParams.set('retry',retry);
  return url.href;
 };
 const modules=ROTARY_ASSETS.slice(0,-1),css=ROTARY_ASSETS.at(-1);
 const sheet=document.createElement(embedded?'style':'link');
 const urls=[];
 try{
  let styled;
  if(embedded)sheet.textContent=embedded[css];
  else{
   sheet.rel='stylesheet';
   sheet.href=local(css);
   styled=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=reject;});
  }
  document.head.append(sheet);
  const tasks=modules.map(name=>{
   if(!embedded)return import(local(name));
   const url=URL.createObjectURL(new Blob([embedded[name]],{type:'text/javascript'}));
   urls.push(url);
   return import(url);
  });
  const [loaded]=await Promise.all([Promise.all(tasks),styled]);
  return Object.freeze(Object.assign({},...loaded));
 }catch(error){
  sheet.remove();
  throw error;
 }finally{
  for(const url of urls)URL.revokeObjectURL(url);
 }
}
export function loadRotary(){
 if(!pending)pending=openRotary().catch(error=>{pending=null;throw error;});
 return pending;
}
