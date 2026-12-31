import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindCameraNavigation,bindTouchGestures,anchoredView,moveViewDrag,withinTap} from '../../../src/ui/touch-gestures.js';
import {createReliefSession} from '../../../src/images/relief-session.js';
import {displayProjection} from '../../../src/images/relief-preview.js';

function surface(){
 const listeners=new Map(),cancelled=[],moves=[];
 let callback;
 const clock={
  addEventListener(type,fn){listeners.set(type,fn);},
  removeEventListener(type){listeners.delete(type);},
  cancelAnimationFrame(){callback=null;},
  requestAnimationFrame(fn){callback=fn;return 1;}
 };
 const release=bindTouchGestures(clock,{clock,move:g=>moves.push(g),cancel:id=>cancelled.push(id)});
 function send(type,pointerId,clientX=0,clientY=0,pointerType='touch'){
  let handled=false;
  listeners.get(type)?.({type,pointerId,clientX,clientY,pointerType,stopImmediatePropagation(){handled=true;}});
  return handled;
 }
 return {send,cancelled,moves,release,flush(){const fn=callback;callback=null;fn?.();}};
}

test('only multitouch takes over, without leaking a final tap or resuming a rotation',()=>{
 const {send,flush,cancelled,moves,release}=surface();
 for(const pointer of ['mouse','pen'])assert.equal(send('pointerdown',9,0,0,pointer),false);
 assert.equal(send('pointerdown',1),false);
 assert.equal(send('pointermove',1,10),false);
 assert.equal(send('pointerdown',2,110),true);
 assert.deepEqual(cancelled,[1]);
 assert.equal(send('pointerdown',3,300),true);
 send('pointermove',1,40,20);
 send('pointermove',2,140,20);
 send('pointermove',3,600);
 flush();
 assert.deepEqual(moves,[{dx:30,dy:20,x:90,y:20,ratio:1}]);
 assert.equal(send('pointerup',3),true);
 assert.equal(send('pointerup',2),true);
 assert.equal(send('pointermove',1,400),true);
 send('pointerdown',4,500);
 send('pointermove',4,502);
 flush();
 assert.equal(moves[1].ratio,1);
 assert.equal(moves[1].dx,1);
 assert.equal(send('pointerup',1),true);
 assert.equal(send('pointerup',4),true);
 assert.equal(send('click',1),true);
 assert.equal(send('pointerdown',5),false);
 assert.equal(send('pointerup',5),false);
 assert.equal(send('click',5),false);
 release();
 assert.equal(send('pointerdown',8),false);
});

test('pinch ignores tremor and short spans, then anchors without a jump and respects limits',()=>{
 const {send,moves,flush}=surface();
 send('pointerdown',1);
 send('pointerdown',2,100);
 for(const x of [109,115,138,69,5,40,38]){
  send('pointermove',2,x);
  flush();
 }
 assert.deepEqual(moves.map(m=>m.ratio),[1,1,1.2,.5,1,1,1]);
 const camera={zoom:2,panX:10,panY:-5};
 const rect={left:5,top:25,width:200,height:100};
 const pinch={x:160,y:100,dx:5,dy:10,ratio:2};
 assert.deepEqual(anchoredView(camera,pinch,rect,1,4),{zoom:4,panX:-25,panY:-15});
 assert.deepEqual(anchoredView(camera,pinch,rect,1,2,2,3),{zoom:2,panX:20,panY:25});
 assert.equal(anchoredView(camera,{...pinch,ratio:.01},rect,.47,3.2).zoom,.47);
 const view={yaw:1,pitch:0,panX:0,panY:0};
 const drag={x:0,y:0,mode:'rotate'};
 assert.equal(moveViewDrag(drag,[0,0],{clientX:2,clientY:0},view,true),view);
 assert.equal(moveViewDrag(drag,[0,0],{clientX:10,clientY:0},view,true).yaw,1.06);
});

test('interrupted touches release the next single finger',()=>{
 for(const end of ['lostpointercapture','pointercancel','blur']){
  const {send,cancelled}=surface();
  send('pointerdown',1);
  send(end,1);
  assert.deepEqual(cancelled,[1]);
  assert.equal(send('pointerdown',2),false);
 }
});

test('second finger rolls back a stroke without changing either history stack',()=>{
 const tones=new Float32Array(100).fill(.4);
 const edit=createReliefSession({width:10,height:10,tones,exact:true});
 const paint=()=>edit.start(5,5,{mode:'raise',radius:3,strength:.6},{widthMM:10,heightMM:10,reliefMM:3});
 paint();
 edit.finish();
 edit.undo();
 assert.equal(edit.canRedo,true);
 paint();
 assert.notDeepEqual(edit.heights,tones);
 edit.cancel();
 assert.deepEqual(edit.heights,tones);
 assert.equal(edit.canUndo,false);
 assert.equal(edit.canRedo,true);
 edit.redo();
 assert.notDeepEqual(edit.heights,tones);
});

test('relief preview offsets use backing pixels without disturbing depth',()=>{
 const stock={nx:10,ny:5,dx:1,dy:1,top:2},view={yaw:.2,tilt:.3,zoom:1};
 const p=[1,2,3],a=displayProjection(stock,view,400,400)(p);
 const b=displayProjection(stock,{...view,panX:10,panY:20},400,400,2)(p);
 assert.deepEqual(b,[a[0]+20,a[1]+40,a[2]]);
});

test('finger jitter neither rotates the camera nor loses a tap, but a returning drag stays a drag',()=>{
 const start=[10,10],view={yaw:0,pitch:0,panX:0,panY:0};
 const finger={pointerType:'touch',clientX:18,clientY:10};
 for(const pointerType of ['pen','mouse']){
  assert.equal(withinTap(start,{...finger,pointerType,clientX:14}),true);
  assert.equal(withinTap(start,{...finger,pointerType,clientX:15}),false);
 }
 for(const zero of [true,false]){
  const drag={mode:'rotate',x:10,y:10,moved:false};
  assert.ok(withinTap(start,finger));
  assert.equal(moveViewDrag(drag,start,finger,view,zero),view);
  assert.equal(drag.moved,false);
  const rotated=moveViewDrag(drag,start,{...finger,clientX:19},view,zero);
  assert.notEqual(rotated.yaw,view.yaw);
  moveViewDrag(drag,start,{...finger,clientX:10},rotated,zero);
  assert.equal(drag.moved,true);
 }
});

test('the wheel stops at the zoom limits, and only leads back from a zoom beyond them',()=>{
 let wheel,view={zoom:1,panX:0,panY:0};
 const canvas={closest:()=>null,addEventListener(type,fn){if(type==='wheel')wheel=fn;}};
 bindCameraNavigation(canvas,()=>view,next=>{view=next;},()=>{});
 const turn=(zoom,deltaY)=>{
  view={...view,zoom};
  wheel({deltaY,preventDefault(){}});
  return view.zoom;
 };
 assert.equal(turn(19,-1000),20);
 assert.equal(turn(.3,1000),.25);
 assert.equal(turn(60,-1000),60);
 assert.ok(turn(60,100)<60&&view.zoom>50);
 assert.equal(turn(.1,1000),.1);
});
