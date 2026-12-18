import assert from 'node:assert/strict';
import {BRAND_NAME,BRAND_ICON_SVG,BRAND_ICON_DATA_URI,initBrandUI} from '../../../src/app/brand.js';

// Verify the asset is genuinely self-contained, including its encoded form.
assert.equal(decodeURIComponent(BRAND_ICON_DATA_URI.slice(BRAND_ICON_DATA_URI.indexOf(',')+1)),BRAND_ICON_SVG);
assert.match(BRAND_ICON_DATA_URI,/^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
assert.equal(/[<>"\s]/.test(BRAND_ICON_DATA_URI),false,'the favicon URL must safely fit an HTML attribute');
assert.ok(Buffer.byteLength(BRAND_ICON_SVG)<1200,'a favicon should not carry a large illustration payload');
assert.doesNotMatch(BRAND_ICON_SVG,/<\s*(script|foreignObject|image|use|style|animate|set|a)\b|\b(?:href|src|on\w+)\s*=|url\s*\(/i);
const tags=[...BRAND_ICON_SVG.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)];assert.deepEqual(tags.map(match=>match[1]),['svg','title','rect','rect','path']);
const attrs=text=>Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(match=>[match[1],match[2]]));
const [svg,,background,boundary,mill]=tags.map(match=>attrs(match[2]));
assert.equal(svg.viewBox,'0 0 64 64');assert.equal(svg.role,'img');assert.equal(svg['aria-label'],BRAND_NAME);assert.match(BRAND_ICON_SVG,/<title>Oficina CAM<\/title>/);

// At 16 px the closed boundary is >=1.5 px thick and leaves a broad hole.
// These geometric checks catch accidental hairlines, cropping and over-detail.
const scale=16/64,stroke=Number(boundary['stroke-width']),x=Number(boundary.x),y=Number(boundary.y),width=Number(boundary.width),height=Number(boundary.height);
assert.ok(stroke*scale>=1.5);assert.ok((width-stroke)*scale>=7);assert.ok((height-stroke)*scale>=7);
assert.ok(x-stroke/2>=8&&y-stroke/2>=8&&x+width+stroke/2<=56&&y+height+stroke/2<=56,'the O has breathing room inside the rounded tile');
assert.equal(background.width,'64');assert.equal(background.height,'64');assert.ok(Number(background.rx)>=10);assert.equal(boundary.fill,'none');assert.ok(Number(boundary.rx)>=12,'the machining boundary stays rounded');
const commands=[...mill.d.matchAll(/([A-Z])([^A-Z]*)/g)];let cursor=[0,0];const vertices=[];
for(const [,command,values] of commands){const n=values.trim().split(/[\s,]+/).filter(Boolean).map(Number);assert.ok(n.every(Number.isFinite));if(command==='M'||command==='L'){assert.equal(n.length,2);cursor=n;}else if(command==='H'){assert.equal(n.length,1);cursor=[n[0],cursor[1]];}else if(command==='V'){assert.equal(n.length,1);cursor=[cursor[0],n[0]];}else assert.equal(command,'Z');if(command!=='Z')vertices.push([...cursor]);}
assert.equal(commands.at(-1)[1],'Z','the cutter is a solid silhouette');
const minX=Math.min(...vertices.map(p=>p[0])),maxX=Math.max(...vertices.map(p=>p[0])),minY=Math.min(...vertices.map(p=>p[1])),maxY=Math.max(...vertices.map(p=>p[1]));
assert.ok((maxX-minX)*scale>=2.5,'the tool body remains visible at favicon size');assert.ok((maxY-minY)*scale>=6);assert.ok(minX>32,'the offset cutter must not turn the O into a generic power button');
assert.ok(minY>=6&&maxX<=54&&maxY<48,'the cutter sits inside the icon with clear margins');assert.ok((minX-(x+stroke/2))*scale>=5,'the cutter leaves the central O opening readable');
function luminance(hex){const linear=hex.match(/[a-f\d]{2}/gi).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];}
for(const foreground of [boundary.stroke,mill.fill]){const light=luminance(foreground),dark=luminance(background.fill);assert.ok((light+.05)/(dark+.05)>4.5,'the small symbol needs strong contrast on its tile');}

// A small DOM harness verifies updates against existing header/favicon markup,
// rather than accepting a new logo that deletes navigation or duplicates icons.
function documentHarness({hasBrand=true,hasMark=true,hasHead=true,icons=0}={}){
 const all=[];
 function node(tag,attributes={}){
  const element={tagName:tag.toUpperCase(),attributes:{...attributes},children:[],style:{},parentNode:null,
   get id(){return this.attributes.id??'';},set id(value){this.attributes.id=value;},get className(){return this.attributes.class??'';},set className(value){this.attributes.class=value;},
   getAttribute(name){return this.attributes[name]??null;},setAttribute(name,value){this.attributes[name]=String(value);},removeAttribute(name){delete this.attributes[name];},
   append(...children){for(const child of children){if(child.parentNode)child.remove();child.parentNode=this;this.children.push(child);}},prepend(child){if(child.parentNode)child.remove();child.parentNode=this;this.children.unshift(child);},
   remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(child=>child!==this);this.parentNode=null;}},
   querySelector(selector){return this.querySelectorAll(selector)[0]??null;},querySelectorAll(selector){const descend=this.children.flatMap(child=>[child,...child.querySelectorAll('*')]);return descend.filter(child=>selector==='*'||selector==='.mark'&&child.className.split(' ').includes('mark')||selector==='svg'&&child.tagName==='SVG'||selector==='link[rel~="icon"]'&&child.tagName==='LINK'&&(child.getAttribute('rel')??'').split(/\s+/).includes('icon'));},
   set innerHTML(value){for(const child of this.children)child.parentNode=null;this.children=[];this.assignedHTML=value;if(value.startsWith('<svg'))this.append(node('svg',attrs(value.match(/^<svg([^>]*)>/)[1])));}
  };all.push(element);return element;
 }
 const head=hasHead?node('head'):null,brand=hasBrand?node('a',{class:'brand',href:'./?keep=project'}):null,mark=hasBrand&&hasMark?node('span',{class:'mark'}):null,wordmark=node('span',{class:'brand-text'});wordmark.textContent='OFICINA CAM';if(mark)brand.append(mark);if(brand)brand.append(wordmark);
 if(head){head.append(node('link',{rel:'stylesheet',href:'workspace.css'}),node('link',{rel:'apple-touch-icon',href:'touch.png'}));for(let i=0;i<icons;i++)head.append(node('link',{rel:i?'shortcut icon':'icon',href:'old-'+i+'.png',sizes:'16x16',media:'(prefers-color-scheme: dark)'}));}
 const doc={head,createElement:node,querySelector:selector=>selector==='a.brand'||selector==='.brand'?brand:null};return {doc,brand,head,wordmark,all};
}
{
 const h=documentHarness({icons:2}),linksBefore=h.head.children.slice(0,2),result=initBrandUI({document:h.doc});assert.equal(result.brand,h.brand);assert.equal(h.brand.getAttribute('href'),'./?keep=project');assert.equal(h.brand.getAttribute('aria-label'),BRAND_NAME);assert.ok(h.brand.children.includes(h.wordmark));assert.equal(h.wordmark.textContent,'OFICINA CAM');
 const mark=h.brand.querySelector('.mark'),icon=mark.querySelector('svg');assert.equal(mark.getAttribute('aria-hidden'),'true');assert.equal(icon.getAttribute('focusable'),'false');assert.equal(icon.getAttribute('width'),'100%');assert.equal(icon.getAttribute('height'),'100%');assert.equal(mark.style.background,'transparent');assert.equal(mark.assignedHTML,BRAND_ICON_SVG);
 const favicons=h.head.querySelectorAll('link[rel~="icon"]');assert.equal(favicons.length,1);assert.equal(favicons[0],result.favicon);assert.equal(result.favicon.getAttribute('type'),'image/svg+xml');assert.equal(result.favicon.getAttribute('sizes'),'any');assert.equal(result.favicon.getAttribute('media'),null);assert.equal(result.favicon.getAttribute('href'),BRAND_ICON_DATA_URI);assert.deepEqual(h.head.children.slice(0,2),linksBefore,'stylesheet and touch-icon links are outside this update');
 const second=initBrandUI({document:h.doc});assert.equal(second.favicon,result.favicon);assert.equal(h.brand.querySelectorAll('.mark').length,1);assert.equal(h.head.querySelectorAll('link[rel~="icon"]').length,1);assert.equal(h.brand.children.filter(child=>child===h.wordmark).length,1);
}
{
 const h=documentHarness({hasMark:false});initBrandUI({document:h.doc});assert.equal(h.brand.children[0].className,'mark');assert.equal(h.brand.children[1],h.wordmark);assert.equal(h.head.querySelectorAll('link[rel~="icon"]').length,1);
 const noBrand=documentHarness({hasBrand:false});assert.equal(initBrandUI({document:noBrand.doc}).brand,null);assert.equal(noBrand.head.querySelectorAll('link[rel~="icon"]').length,1);
 const noHead=documentHarness({hasHead:false});assert.equal(initBrandUI({document:noHead.doc}).favicon,null);assert.equal(noHead.brand.getAttribute('aria-label'),BRAND_NAME);assert.deepEqual(initBrandUI({document:null}),{brand:null,favicon:null});
}
for(const [url,href] of [['file:///C:/Oficina%20CAM/Oficina-CAM.html',null],['https://example.test/cam/','./']]){
 const h=documentHarness();h.doc.location=new URL(url);h.brand.setAttribute('href','./');
 for(let run=0;run<2;run++){
  initBrandUI({document:h.doc});assert.equal(h.brand.getAttribute('href'),href,url);
  assert.equal(h.brand.getAttribute('aria-label'),BRAND_NAME);assert.ok(h.brand.children.includes(h.wordmark));
 }
}
console.log('PASS: offline vector brand, small-size geometry and contrast, safe encoded SVG, accessible preserved wordmark/navigation, favicon replacement and idempotent DOM initialization.');
