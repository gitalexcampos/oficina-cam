// @ts-check
import {SaxesParser} from 'saxes';

const svgNamespace='http://www.w3.org/2000/svg';
const forbidden=new Set(['script','foreignobject','animate','set','animatetransform','animatemotion','animatecolor','discard']);
const fields=new Set([
 'viewBox','preserveAspectRatio','width','height','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','points','d',
 'transform','style','display','visibility','fill','fill-rule','opacity','fill-opacity','stroke','stroke-width',
 'stroke-dasharray','clip-path','mask','filter','marker-start','marker-mid','marker-end'
]);
const invalid=()=>Error('Documento SVG inválido.');
const active=()=>Error('SVG com conteúdo ativo ou referência externa não pode ser importado.');
const limit=()=>Error('O vetor excede o limite de segmentos.');

/** @typedef {{localName:string,namespaceURI:string,getAttribute:(key:string)=>string|null,children:SvgNode[]}} SvgNode */

// Plain geometry records only. No document, browser resource loader, URL attributes or text content.
// Check all tags, including children of hidden groups and definitions, before returning the root.
/** @param {string} text @returns {SvgNode} */
export function parseSvgGeometry(text){
 const parser=new SaxesParser({xmlns:true});
 /** @type {SvgNode[]} */
 const stack=[];
 /** @type {SvgNode[]} */
 const roots=[];
 let count=0;
 parser.on('error',()=>{throw invalid();});
 parser.on('doctype',()=>{throw active();});
 parser.on('processinginstruction',({target})=>{
  if(target.toLowerCase()==='xml-stylesheet')throw active();
 });
 parser.on('opentag',tag=>{
  if(++count>80000||stack.length>128)throw limit();
  const name=tag.local.toLowerCase();
  if(forbidden.has(name))throw active();
  if(name==='style')throw Error('Expanda estilos CSS e efeitos antes de importar o SVG.');
  if(!stack.length&&(roots.length||tag.local!=='svg'||tag.uri!==svgNamespace))throw invalid();
  /** @type {Map<string,string>} */
  const values=new Map();
  for(const attr of Object.values(tag.attributes)){
   if(/^on/i.test(attr.local))throw active();
   if(!attr.prefix&&fields.has(attr.name))values.set(attr.name,attr.value);
  }
  /** @type {SvgNode} */
  const node={localName:tag.local,namespaceURI:tag.uri,getAttribute:key=>values.get(key)??null,children:[]};
  if(stack.length)stack[stack.length-1].children.push(node);
  else roots.push(node);
  stack.push(node);
 });
 parser.on('closetag',()=>{stack.pop();});
 parser.write(text).close();
 if(roots.length!==1||stack.length)throw invalid();
 return roots[0];
}
