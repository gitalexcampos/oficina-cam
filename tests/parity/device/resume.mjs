// @ts-check
// P15. Send each P51 revolution through two consecutive in-memory driver sessions.
import assert from 'node:assert/strict';
import {initSpaceMouse} from '../../../src/ui/spacemouse.js';
import {scenario} from '../view/camera-oracle.mjs';

function rotated({matrix,pivot},frame){
 const angle=2*Math.PI*frame/24;
 const sin=Math.sin(angle);
 const cos=Math.cos(angle);
 const values=matrix.slice();
 for(const offset of [0,4,8,12]){
  const x=offset===12?pivot[0]:0;
  const y=offset===12?pivot[1]:0;
  const dx=matrix[offset]-x;
  const dy=matrix[offset+1]-y;
  values[offset]=x+dx*cos-dy*sin;
  values[offset+1]=y+dx*sin+dy*cos;
 }
 return values.map(n=>n===0?0:n);
}

function revolution(viewport,index){
 const events=[];
 const expected=[];
 const size=[123,57,31];
 const [w,d,z]=size;
 const {id,input}=scenario('resume-'+index,send=>{
  const clients=[];
  class Driver {
   constructor(client){clients.push(client);}
   connect(){return 1;}
   create3dmouse(){}
   close(){}
  }
  let allowed=true;
  let pending=null;
  const controller=initSpaceMouse({
   Driver,viewport:new EventTarget(),window:{},document:{hidden:false,hasFocus:()=>true},
   canNavigate:()=>allowed,
   setTimeout(fn){
    pending=fn;
    return fn;
   },
   clearTimeout(fn){
    assert.equal(pending,fn);
    pending=null;
   },
   navigation:{
    getViewMatrix:()=>send('read').matrix,
    setViewMatrix:values=>send('matrix',values).accepted,
    getViewExtents:()=>send('read').extents,
    setViewExtents:values=>send('extents',values).accepted,
    getModelExtents:()=>[0,0,-z,w,d,0],
    getPivotPosition:()=>send('read').pivot
   }
  });
  const initial=send('read');
  function step(op,values=[],advance=false){
   const previous=expected.at(-1)??initial;
   events.push({op,values});
   switch(op){
    case 'connect':
     void controller.connect();
     assert(controller.getState().connecting);
     assert(pending);
     break;
    case 'ready':
     clients.at(-1).onConnect();
     clients.at(-1).on3dmouseCreated();
     clients.at(-1).onStartMotion();
     assert(controller.getState().connected);
     assert.equal(pending,null);
     break;
    case 'disconnect':
     controller.disconnect();
     assert.equal(controller.getState().state,'disconnected');
     break;
    case 'modal':
    case 'allow':
     allowed=op==='allow';
     controller.refreshFocus();
     break;
    case 'matrix':
     clients.at(-1).setViewMatrix(values);
     break;
    case 'stale':
     clients.at(-2).setViewMatrix(values);
     break;
    default:assert.fail(op);
   }
   const next=send('read');
   if(advance){
    assert.equal(next.changes,previous.changes+1);
    assert.equal(next.draws,previous.draws+3);
    assert.deepEqual(next.pivot,initial.pivot);
   }else assert.deepEqual(next,previous,op);
   expected.push(next);
  }
  try{
   step('connect');
   step('ready');
   for(let frame=1;frame<=24;frame++){
    const values=rotated(initial,frame);
    // Replay the same valid next frame on both sides of every input gate.
    if(frame===13){
     step('disconnect');
     step('matrix',values);
     step('connect');
     step('stale',values);
     step('matrix',values);
     step('ready');
     step('stale',values);
    }
    if(frame===19){
     step('modal');
     step('matrix',values);
     step('allow');
     step('stale',values);
    }
    step('matrix',values,true);
   }
   assert.equal(clients.length,2);
   const final=expected.at(-1);
   assert.equal(final.changes,24);
   for(const field of ['matrix','view','extents','pivot','pixel']){
    assert.equal(final[field].length,initial[field].length);
    final[field].forEach((v,i)=>assert(Math.abs(v-initial[field][i])<=1e-7,field+' '+i));
   }
  }finally{
   controller.destroy();
  }
 },{size,viewport});
 // Expose only the driver events and their post-event reads, excluding camera queries.
 return {id,input:{...input,events},expected};
}

export function resume(){
 return [[2300,1757/1.5],[860,570],[768,1024],[1024,768]].map(revolution);
}
