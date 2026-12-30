import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCameraRedraw} from '../../../src/ui/camera-redraw.js';

function camera(){
 let view=0;
 const callbacks=[],paints=[],cancelled=[];
 const redraw=createCameraRedraw(()=>paints.push(view),{
  requestAnimationFrame(fn){return callbacks.push(fn)-1;},
  cancelAnimationFrame(id){cancelled.push(id);}
 });
 return {redraw,paints,cancelled,callbacks,move(){view++;redraw.request();}};
}

test('camera paints immediately and merges bursts without losing the final pose',()=>{
 const {move,paints,callbacks}=camera();
 move();assert.deepEqual(paints,[1]);
 for(let i=0;i<100;i++)move();
 assert.equal(callbacks.length,1);
 callbacks[0]();assert.deepEqual(paints,[1,101]);
 move();callbacks[1]();assert.deepEqual(paints,[1,101,102]);
});

test('a resize or simulation paint consumes pending work, and picking can flush it first',()=>{
 const {move,paints,callbacks,redraw}=camera();
 move();move();redraw.presented();callbacks[0]();
 assert.deepEqual(paints,[1]);
 move();move();redraw.flush();assert.deepEqual(paints,[1,3,4]);
 callbacks[1]();assert.deepEqual(paints,[1,3,4]);
});

test('a late callback after pagehide cannot consume a restored page’s input',()=>{
 const {move,paints,callbacks,redraw,cancelled}=camera();
 move();move();redraw.cancel();assert.deepEqual(cancelled,[0]);
 move();move();callbacks[0]();assert.deepEqual(paints,[1,3]);
 callbacks[1]();assert.deepEqual(paints,[1,3,4]);
});

test('scheduled motion paints once per frame, with the latest pose',()=>{
 const {paints,callbacks,redraw,move}=camera();
 for(let i=0;i<5;i++)redraw.schedule();
 assert.deepEqual(paints,[]);
 assert.equal(callbacks.length,1);
 callbacks[0]();
 assert.equal(paints.length,1);
 redraw.schedule();
 redraw.presented();
 callbacks[1]();
 assert.equal(paints.length,1,'another paint already showed this pose');
 redraw.schedule();
 move();
 assert.equal(callbacks.length,3);
 callbacks[2]();
 assert.deepEqual(paints,[0,1],'mouse and SpaceMouse share the frame');
});
