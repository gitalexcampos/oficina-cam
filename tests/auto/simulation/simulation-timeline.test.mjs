import assert from 'node:assert/strict';
import {initSimulationTimeline} from '../../../src/simulation/simulation-timeline.js';

class Target{
 constructor(){this.listeners=new Map();this.style={};this.hidden=false;this.classList={add(){},remove(){}};}
 addEventListener(type,fn,capture){const list=this.listeners.get(type)??[];list.push({fn,capture});this.listeners.set(type,list);}
 removeEventListener(type,fn,capture){this.listeners.set(type,(this.listeners.get(type)??[]).filter(x=>x.fn!==fn||x.capture!==capture));}
 dispatch(type,fields={}){const event={type,button:0,isPrimary:true,pointerId:7,clientX:100,clientY:100,defaultPrevented:false,stopped:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;},...fields};for(const {fn} of this.listeners.get(type)??[])fn(event);return event;}
 count(){return [...this.listeners.values()].reduce((n,list)=>n+list.length,0);}
 focus(){this.focused=true;}
 setPointerCapture(id){this.capture=id;}
 releasePointerCapture(id){if(this.capture===id)this.capture=null;}
}
function fixture(saved=null){
 const values=new Map(saved===null?[]:[['oficina-cam-simulation-timeline-v1',saved]]),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)},observers=[];
 const win=new Target();win.localStorage=storage;win.ResizeObserver=class{constructor(callback){this.callback=callback;this.nodes=[];observers.push(this);}observe(node){this.nodes.push(node);}disconnect(){this.nodes=[];this.disconnected=true;}};
 const doc=new Target();doc.defaultView=win;const container=new Target();container.clientWidth=800;container.clientHeight=500;container.getBoundingClientRect=()=>({left:230,top:140,width:container.clientWidth,height:container.clientHeight});
 const panel=new Target();panel.ownerDocument=doc;panel.width=460;panel.height=100;panel.getBoundingClientRect=()=>({left:230+(parseFloat(panel.style.left)||0),top:140+(parseFloat(panel.style.top)||0),width:panel.hidden?0:panel.width,height:panel.hidden?0:panel.height});
 const handle=new Target(),resetButton=new Target();const api=initSimulationTimeline({panel,handle,container,resetButton});
 const point=()=>[parseFloat(panel.style.left),parseFloat(panel.style.top)],savedPosition=()=>JSON.parse(values.get('oficina-cam-simulation-timeline-v1')??'null');
 return {api,panel,handle,container,doc,win,resetButton,observers,values,storage,point,savedPosition};
}

const f=fixture();assert.deepEqual(f.point(),[170,388],'initial location is lower center, inside 12 px margins');assert.equal(f.handle.style.touchAction,'none');
const sliderStart=f.panel.dispatch('pointerdown');assert.equal(sliderStart.stopped,true);assert.equal(sliderStart.defaultPrevented,false,'range native interaction remains enabled');f.doc.dispatch('pointermove',{clientX:300,clientY:10});assert.deepEqual(f.point(),[170,388],'interacting with a slider never drags its panel');
f.handle.dispatch('pointerdown',{button:2});f.doc.dispatch('pointermove',{clientX:300});assert.deepEqual(f.point(),[170,388],'right mouse button is ignored');
f.handle.dispatch('pointerdown',{isPrimary:false});assert.equal(f.doc.count(),0,'secondary touch is ignored');
const down=f.handle.dispatch('pointerdown');assert.equal(down.defaultPrevented,true);assert.equal(f.handle.focused,true);assert.equal(f.handle.capture,7);
f.doc.dispatch('pointermove',{pointerId:99,clientX:500});assert.deepEqual(f.point(),[170,388],'another pointer cannot move the panel');
f.doc.dispatch('pointermove',{clientX:180,clientY:-60});assert.deepEqual(f.point(),[250,228]);
f.doc.dispatch('pointermove',{clientX:10000,clientY:-10000});assert.deepEqual(f.point(),[328,12],'drag is clamped inside the viewport');
f.doc.dispatch('pointerup');assert.equal(f.handle.capture,null);assert.equal(f.doc.count(),0,'transient document listeners are released');assert.deepEqual(f.savedPosition(),{version:1,x:1,y:0});
f.container.clientWidth=500;f.container.clientHeight=220;f.observers[0].callback();assert.deepEqual(f.point(),[28,12],'saved position follows the available area when inspector opens');
f.container.clientWidth=900;f.container.clientHeight=650;f.observers[0].callback();assert.deepEqual(f.point(),[428,12],'normalized position is retained through resizing');
f.handle.dispatch('keydown',{key:'ArrowLeft'});assert.deepEqual(f.point(),[418,12]);f.handle.dispatch('keydown',{key:'ArrowDown',shiftKey:true});assert.deepEqual(f.point(),[418,52]);
f.handle.dispatch('keydown',{key:'ArrowLeft',ctrlKey:true});assert.deepEqual(f.point(),[418,52],'browser modifier shortcuts remain untouched');
f.handle.dispatch('keydown',{key:'Home'});assert.deepEqual(f.point(),[220,538]);assert.equal(f.savedPosition(),null,'Home restores the automatic lower-center anchor');
f.container.clientWidth=700;f.observers[0].callback();assert.deepEqual(f.point(),[120,538],'reset position remains bottom-centered after resize');
f.handle.dispatch('pointerdown');f.doc.dispatch('pointermove',{clientX:160,clientY:80});f.doc.dispatch('pointercancel');assert.deepEqual(f.point(),[180,518]);assert.equal(f.doc.count(),0);assert.equal(f.handle.capture,null);
f.handle.dispatch('pointerdown');f.handle.dispatch('lostpointercapture');assert.equal(f.doc.count(),0);assert.equal(f.handle.capture,null);
f.handle.dispatch('pointerdown');f.api.setVisible(false);assert.equal(f.panel.hidden,true);assert.equal(f.doc.count(),0,'closing simulation ends drag');
f.container.clientWidth=600;f.api.setVisible(true);assert.equal(f.panel.hidden,false);assert.ok(f.point()[0]>=12&&f.point()[0]<=128,'reopening clamps in current viewport');
f.resetButton.dispatch('click');assert.deepEqual(f.point(),[70,538]);
f.container.clientWidth=300;f.container.clientHeight=70;f.observers[0].callback();assert.deepEqual(f.point(),[0,0],'oversized layout never gets negative coordinates');
f.container.clientWidth=800;f.container.clientHeight=500;f.observers[0].callback();assert.deepEqual(f.point(),[170,388]);
f.handle.dispatch('pointerdown');f.api.dispose();assert.equal(f.doc.count(),0);assert.equal(f.panel.count(),0);assert.equal(f.handle.count(),0);assert.equal(f.win.count(),0);assert.equal(f.resetButton.count(),0);assert.equal(f.observers[0].disconnected,true);assert.equal(f.handle.style.touchAction,undefined);f.api.setVisible(false);assert.equal(f.panel.hidden,false,'disposed APIs do not mutate UI');

const restored=fixture(JSON.stringify({version:1,x:.25,y:.75}));assert.deepEqual(restored.point(),[91,294]);restored.api.dispose();
for(const saved of ['not-json','null','{"version":1,"x":9,"y":0}','{"version":1,"x":0,"y":-1}','{"version":1,"x":"0.5","y":0}','{"version":2,"x":0,"y":0}']){const trial=fixture(saved);assert.deepEqual(trial.point(),[170,388]);trial.api.dispose();}
const locked=fixture();locked.api.dispose();Object.defineProperty(locked.win,'localStorage',{get(){throw Error('Storage denied');}});const denied=initSimulationTimeline({panel:locked.panel,handle:locked.handle,container:locked.container,resetButton:locked.resetButton});locked.handle.setPointerCapture=()=>{throw Error('No capture');};locked.handle.dispatch('pointerdown');locked.doc.dispatch('pointermove',{clientX:110,clientY:50});locked.doc.dispatch('pointerup');assert.deepEqual(locked.point(),[180,338],'document fallback works without pointer capture or storage');denied.dispose();
const failing=fixture();failing.api.dispose();const failureSafe=initSimulationTimeline({...failing,storage:{getItem(){throw Error('Denied');},setItem(){throw Error('Quota');},removeItem(){throw Error('Denied');}}});failing.handle.dispatch('keydown',{key:'ArrowLeft'});failing.resetButton.dispatch('click');assert.deepEqual(failing.point(),[170,388]);failureSafe.dispose();
console.log('PASS: movable simulation timeline, isolated slider events, bounded drag and keyboard movement, normalized resize/storage, reset, pointer cancellation and cleanup.');
