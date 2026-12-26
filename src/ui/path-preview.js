import {toolpathDisplay} from './path-display.js';

const kinds=['travel','cut','entry'];
const limit=40000,maximum=0xffffffff;

function validTicket(ticket){
 return typeof ticket?.owner==='string'&&ticket.owner.length>0&&ticket.owner.length<=1024&&
  Number.isSafeInteger(ticket.revision)&&ticket.revision>=0&&Number.isSafeInteger(ticket.generation)&&ticket.generation>0;
}

// A preview is optional, even in a calculation that explicitly requested it.
// Its failure must never discard an otherwise usable machining result.
export function preparePathPreview(result,ticket){
 if(!validTicket(ticket))return null;
 const refs={indices:[]};
 const {segments,count,simplified}=toolpathDisplay(result,limit,refs);
 if(count>maximum||refs.motionCount>maximum)return null;
 const coordinates=new Float64Array(6*segments.length),categories=new Uint8Array(segments.length);
 const motions=Uint32Array.from(refs.indices);
 for(let i=0;i<segments.length;i++){
  const {a,b,kind}=segments[i];
  coordinates.set(a,6*i);coordinates.set(b,6*i+3);categories[i]=kinds.indexOf(kind);
 }
 return {ticket,count,simplified,motionCount:refs.motionCount,coordinates,categories,motions};
}

function owns(array,Type,length){
 return array instanceof Type&&array.length===length&&array.buffer instanceof ArrayBuffer&&
  !array.buffer.resizable&&array.byteOffset===0&&array.buffer.byteLength===length*Type.BYTES_PER_ELEMENT;
}

// Only expose a bounded, complete sample after checking the response. Motion
// ordinals refer to the unfiltered simulation stream (including dwell). A
// single clipped move can account for up to three consecutive fragments.
export function readPathPreview(preview,expected){
 if(!preview||!validTicket(expected))return null;
 const {ticket,count,simplified,motionCount,coordinates,categories,motions}=preview;
 if(!Number.isInteger(count)||count<=0||count>maximum)return null;
 const n=Math.min(count,limit);
 if(!validTicket(ticket)||ticket.owner!==expected.owner||ticket.revision!==expected.revision||
    ticket.generation!==expected.generation||
    simplified!==(count>limit)||!Number.isInteger(motionCount)||motionCount<=0||motionCount>maximum||count>3*motionCount||
    !owns(coordinates,Float64Array,6*n)||!owns(categories,Uint8Array,n)||!owns(motions,Uint32Array,n)||
    new Set([coordinates.buffer,categories.buffer,motions.buffer]).size!==3)return null;
 for(let i=0;i<coordinates.length;i++)if(!Number.isFinite(coordinates[i]))return null;
 const segments=new Array(n);
 for(let i=0;i<n;i++){
  if(categories[i]>=kinds.length||motions[i]>=motionCount||(i>0&&motions[i]<motions[i-1])||(i>=3&&motions[i]===motions[i-3]))return null;
  const j=i*6;
  segments[i]={a:[coordinates[j],coordinates[j+1],coordinates[j+2]],
   b:[coordinates[j+3],coordinates[j+4],coordinates[j+5]],kind:kinds[categories[i]]};
 }
 return {segments,count,simplified,motions};
}
