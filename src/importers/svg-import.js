import {svgCircleData,svgPathData,svgTokens,svgMatrix,svgTransform} from './svg-curves.js';

import {dxfBounds} from './dxf.js';

const mmPerPixel=25.4/96,units={'':1,px:1,mm:1/mmPerPixel,cm:10/mmPerPixel,in:96,pt:96/72,pc:16,q:.25/mmPerPixel};
function length(value,fallback=0){
 if(value===null)return fallback;
 const m=/^\s*([-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?)\s*(mm|cm|in|px|pt|pc|q)?\s*$/i.exec(value);
 if(!m)throw Error('Unidade SVG não suportada.');return Number(m[1])*units[(m[2]??'').toLowerCase()];
}
function zeroOpacity(value){
 return typeof value==='string'&&Number(value.replace(/%$/,''))===0;
}
function rootMapping(root){
 const attr=k=>root.getAttribute(k),vb=attr('viewBox')===null?null:svgTokens(attr('viewBox'));
 if(vb&&(vb.length!==4||vb[2]<=0||vb[3]<=0))throw Error('viewBox SVG inválido.');
 const dim=k=>attr(k)===null||/%\s*$/.test(attr(k))?null:length(attr(k));
 let w=dim('width'),h=dim('height');
 const physical=['width','height'].some(k=>/(?:mm|cm|in|pt|pc|q)\s*$/i.test(attr(k)??''));
 if(vb){w??=h===null?vb[2]:h*vb[2]/vb[3];h??=w*vb[3]/vb[2];}
 if((w!==null&&w<=0)||(h!==null&&h<=0))throw Error('Dimensões SVG inválidas.');
 let sx=1,sy=1,tx=0,ty=0;
 if(vb){
  sx=w/vb[2];sy=h/vb[3];const aspect=(attr('preserveAspectRatio')??'xMidYMid meet').trim();
  if(aspect!=='none'){
   const m=/^x(Min|Mid|Max)Y(Min|Mid|Max)(?:\s+(meet|slice))?$/.exec(aspect);if(!m)throw Error('viewBox SVG inválido.');
   const factor={Min:0,Mid:.5,Max:1};sx=sy=m[3]==='slice'?Math.max(sx,sy):Math.min(sx,sy);
   tx=(w-vb[2]*sx)*factor[m[1]];ty=(h-vb[3]*sy)*factor[m[2]];
  }
  tx-=vb[0]*sx;ty-=vb[1]*sy;
 }
 return {matrix:[sx*mmPerPixel,0,0,-sy*mmPerPixel,tx*mmPerPixel,-ty*mmPerPixel],ambiguous:!physical,viewport:w!==null&&h!==null?[w*mmPerPixel,h*mmPerPixel]:null};
}
export function readSVG(text,scale=1){
 if(text instanceof ArrayBuffer){
  if(text.byteLength>8e6)throw Error('Escolha um SVG de até 8 MB.');
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(text);}
  catch{throw Error('Documento SVG inválido.');}
 }
 if(typeof text!=='string'||text.length>8e6||!Number.isFinite(scale)||scale<=0)throw Error('Escolha um SVG de até 8 MB.');
 if(/<!\s*(?:DOCTYPE|ENTITY)|<\?xml-stylesheet/i.test(text))throw Error('SVG com conteúdo ativo ou referência externa não pode ser importado.');
 const doc=new DOMParser().parseFromString(text,'application/xml'),root=doc.documentElement;
 if(root.localName!=='svg'||root.namespaceURI!=='http://www.w3.org/2000/svg'||doc.getElementsByTagName('parsererror').length)throw Error('Documento SVG inválido.');
 const input=rootMapping(root),segments=[],vectorPaths=[],warnings=new Set();let groups=0,visited=0;
 const unsupported='Elementos SVG ignorados';
 const nodes=doc.getElementsByTagName('*');if(nodes.length>80000)throw Error('O vetor excede o limite de segmentos.');
 for(const node of nodes){
  const tag=node.localName.toLowerCase();
  if(['script','foreignobject','animate','set','animatetransform','animatemotion'].includes(tag)||
   Array.from(node.attributes).some(a=>/^on/i.test(a.localName)))
   throw Error('SVG com conteúdo ativo ou referência externa não pode ser importado.');
  if(tag==='style')throw Error('Expanda estilos CSS e efeitos antes de importar o SVG.');
 }
 function walk(node,base,parent,level){
  if(++visited>80000||level>128)throw Error('O vetor excede o limite de segmentos.');
  const tag=node.localName,attr=k=>node.getAttribute(k),style={...parent};
  if(node.namespaceURI!==root.namespaceURI||['metadata','title','desc'].includes(tag))return;
  if(tag==='defs')return;
  if(tag==='image'){warnings.add('Imagens embutidas ou vinculadas não foram importadas.');return;}
  if(tag==='text'||tag==='tspan'){warnings.add('Converta o texto em caminhos para importá-lo.');return;}
  const inline={};
  for(const item of (attr('style')??'').split(';')){const j=item.indexOf(':');if(j>0)inline[item.slice(0,j).trim().toLowerCase()]=item.slice(j+1).replace(/!important\s*$/i,'').trim();}
  for(const key of ['display','visibility','fill','fill-rule','opacity','fill-opacity','stroke','stroke-width','stroke-dasharray','clip-path','mask','filter','marker-start','marker-mid','marker-end']){
   const v=inline[key]??attr(key);if(v!==null&&v!=='inherit')style[key]=v;
  }
  if(style.display==='none'||zeroOpacity(style.opacity))return;
  if(inline.transform||['clip-path','mask','filter','marker-start','marker-mid','marker-end'].some(k=>style[k]&&style[k]!=='none')||/url\s*\(/i.test((style.fill??'')+(style.stroke??'')))throw Error('Expanda estilos CSS e efeitos antes de importar o SVG.');
  const mat=svgMatrix(base,svgTransform(attr('transform')??''));
  if(!mat.every(Number.isFinite)||Math.abs(mat[0]*mat[3]-mat[1]*mat[2])<1e-15)throw Error('Transformação SVG inválida.');
  if(tag==='g'||tag==='svg'&&node===root){for(const child of node.children)walk(child,mat,style,level+1);return;}
  if(style.visibility==='hidden'||style.visibility==='collapse')return;
  const n=k=>length(attr(k)),ellipse=(cx,cy,rx,ry)=>'M '+(cx+rx)+' '+cy+' A '+[rx,ry,0,0,1,cx-rx,cy,rx,ry,0,0,1,cx+rx,cy].join(' ')+' Z';
  let data,circle;
  if(tag==='path')data=attr('d')??'';
  else if(tag==='line')data='M '+n('x1')+' '+n('y1')+' L '+n('x2')+' '+n('y2');
  else if(tag==='circle'||tag==='ellipse'){
   const rx=n(tag==='circle'?'r':'rx'),ry=n(tag==='circle'?'r':'ry');if(rx===0||ry===0)return;
   const cx=n('cx'),cy=n('cy');
   if(tag==='circle')circle=svgCircleData(cx,cy,rx,mat);
   if(!circle)data=ellipse(cx,cy,rx,ry);
  }
  else if(tag==='polyline'||tag==='polygon'){const pts=svgTokens(attr('points')??'');if(pts.length%2)throw Error('Coordenadas ou caminho SVG inválidos.');if(pts.length<4)return;data='M '+pts.join(' ')+(tag==='polygon'?' Z':'');}
  else if(tag==='rect'){
   const x=n('x'),y=n('y'),w=n('width'),h=n('height');if(w<=0||h<=0)return;
   const rx=Math.min(w/2,length(attr('rx'),n('ry'))),ry=Math.min(h/2,length(attr('ry'),n('rx')));
   data=rx&&ry?`M ${x+rx} ${y} h ${w-2*rx} a ${rx} ${ry} 0 0 1 ${rx} ${ry} v ${h-2*ry} a ${rx} ${ry} 0 0 1 ${-rx} ${ry} h ${2*rx-w} a ${rx} ${ry} 0 0 1 ${-rx} ${-ry} v ${2*ry-h} a ${rx} ${ry} 0 0 1 ${rx} ${-ry} Z`:`M ${x} ${y} h ${w} v ${h} h ${-w} Z`;
  }else{warnings.add(unsupported+' · '+tag);return;}
  if(style.stroke&&style.stroke!=='none'&&(style['stroke-width']||style['stroke-dasharray']&&style['stroke-dasharray']!=='none'))warnings.add('O Trace segue o centro do traço. Espessuras e tracejados não são expandidos.');
  const fill=(style.fill??'').trim().toLowerCase(),alpha=fill.match(/^(?:rgba?|hsla?)\([^)]*(?:,|\/)\s*([.\d]+%?)\s*\)$/);
  const clearFill=fill==='transparent'||/^#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)$/.test(fill)||alpha&&(/^(?:rgba|hsla)\(/.test(fill)||fill.includes('/'))&&zeroOpacity(alpha[1]);
  const rule=fill==='none'||clearFill||zeroOpacity(style['fill-opacity'])?'none':style['fill-rule']??'nonzero';
  if(!['none','nonzero','evenodd'].includes(rule))throw Error('Regra de preenchimento SVG inválida.');
  const group=groups++;
  for(const path of circle?[circle]:svgPathData(data,mat,undefined,tag!=='circle')){
   const first=segments.length;
   if(first+path.edges.length>40000)throw Error('O vetor excede o limite de segmentos.');
   for(const edge of path.edges)segments.push(edge);
   vectorPaths.push({first,count:path.edges.length,closed:path.closed,group,rule,...(path.approximated?{approximated:true}:{})});
   if(!path.closed||rule==='none')warnings.add('Traços abertos ou sem preenchimento ficam disponíveis para Trace.');
  }
 }
 walk(root,svgMatrix([scale,0,0,scale,0,0],input.matrix),{},0);
 if(!segments.length)throw Error(['O SVG não contém geometria vetorial suportada.',...warnings].join(' '));
 if(input.viewport){
  const {min,max}=dxfBounds(segments),[w,h]=input.viewport;
  if(min[0]<-.002||max[0]>w*scale+.002||max[1]>.002||min[1]<-h*scale-.002)warnings.add('Há geometria fora da página SVG. A prévia conserva os contornos inteiros.');
 }
 return {segments,vectorPaths,sourceFormat:'svg',unit:'mm',skipped:{},ambiguous:input.ambiguous,warnings:[...warnings]};
}
