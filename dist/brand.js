export const BRAND_NAME='Oficina CAM';

// An O-shaped machining boundary and an offset end mill. The broad strokes
// and solid colors remain distinct at 16 px; no fonts, filters or assets load.
export const BRAND_ICON_SVG='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Oficina CAM"><title>Oficina CAM</title><rect width="64" height="64" rx="14" fill="#142638"/><rect x="13" y="15" width="38" height="36" rx="15" fill="none" stroke="#B7E7F5" stroke-width="6"/><path d="M39 8H49V29L44 36L39 29Z" fill="#4DD9EA" stroke="#142638" stroke-width="3" stroke-linejoin="round"/></svg>';
export const BRAND_ICON_DATA_URI='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(BRAND_ICON_SVG);

// Keep the web navigation target. The symbol is decorative
// inside the named link; the same standalone SVG also serves as the favicon.
export function initBrandUI({document:doc=globalThis.document}={}){
 if(!doc)return {brand:null,favicon:null};
 const brand=doc.querySelector('a.brand')??doc.querySelector('.brand');
 if(brand){
  // In a standalone HTML file, "./" would leave the project for a directory listing.
  if(doc.location?.protocol==='file:')brand.removeAttribute('href');
  let mark=brand.querySelector('.mark');if(!mark){mark=doc.createElement('span');mark.className='mark';brand.prepend(mark);}
  mark.setAttribute('aria-hidden','true');mark.style.background='transparent';mark.style.padding='0';mark.style.flexShrink='0';mark.innerHTML=BRAND_ICON_SVG;
  const svg=mark.querySelector('svg');svg.setAttribute('width','100%');svg.setAttribute('height','100%');svg.setAttribute('focusable','false');svg.style.display='block';
  brand.setAttribute('aria-label',BRAND_NAME);
 }
 let favicon=null;
 if(doc.head){
  const existing=[...doc.head.querySelectorAll('link[rel~="icon"]')];favicon=existing.find(link=>link.id==='oficina-cam-favicon')??existing[0]??doc.createElement('link');
  favicon.id='oficina-cam-favicon';favicon.setAttribute('rel','icon');favicon.setAttribute('type','image/svg+xml');favicon.setAttribute('sizes','any');favicon.setAttribute('href',BRAND_ICON_DATA_URI);favicon.removeAttribute('media');
  if(favicon.parentNode!==doc.head)doc.head.append(favicon);
  for(const obsolete of existing)if(obsolete!==favicon)obsolete.remove();
 }
 return {brand,favicon};
}
