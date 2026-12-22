import {test} from 'node:test';
import assert from 'node:assert/strict';
import {confirmRotaryOutput,rotaryGuardText} from '../../../src/cam/rotary/rotary-guards.js';

const machine={holderDiameter:22,holderLength:20,rotaryA:{chuck:{},jaws:{}}};
const index={postProcessor:'ddcs41',letter:'B',angles:[120,30,360],rate:250.25,safeZ:48.01,stopMs:1200,settleMs:600,reverse:true};
const en=key=>rotaryGuardText(key,'en');

// Mock only controls present in the rendered dialog. Closing without a
// button also models Escape.
function outputDocument(){
 let current;
 const doc={
  body:{append(dialog){current=dialog;}},
  getElementById(id){return current?.id===id?current:null;},
  control(id){return current?.querySelector('#rotary-output-'+id);},
  check(id,value=true){const input=doc.control(id);input.checked=value;input.onchange();},
  createElement(tag){
   assert.equal(tag,'dialog');
   const controls=new Map(),aria={};
   return {
    dataset:{},setAttribute(key,value){aria[key]=value;},
    set innerHTML(markup){
     for(const [html,id] of markup.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){
      controls.set('#'+id,{disabled:html.includes(' disabled')});
     }
    },
    querySelector(selector){return controls.get(selector);},
    showModal(){
     for(const key of ['aria-labelledby','aria-describedby']){
      for(const id of aria[key].split(' '))assert.ok(controls.get('#'+id)?.textContent,id);
     }
    },
    close(){this.onclose();},
    remove(){current=null;}
   };
  }
 };
 return doc;
}

test('DDCS 4.1 review uses emitted axis, direction, speed, waits and Z even with a complete fixture',async()=>{
 const doc=outputDocument();
 const result=confirmRotaryOutput(machine,true,en,doc,index);
 const data=doc.control('ddcs-data').textContent;
 for(const value of ['B ∥ X','0° … 360°','+B (+Y → −Z)','F250.25 °/min','48.01 mm'])assert.ok(data.includes(value),value);
 assert.match(doc.control('ddcs-wait').textContent,/M5 1200 ms · B 600 ms/);
 assert.match(doc.control('ddcs-params').textContent,/#036=0.*#039=1.*#101=0.*#120=1/);
 assert.equal(doc.control('ack'),undefined);
 assert.equal(doc.control('proceed').textContent,en('ddcsPreview'));
 assert.equal(doc.control('proceed').disabled,true);
 assert.equal(await confirmRotaryOutput(machine,false,en,doc,index),'cancel');
 doc.check('ddcs-ack');
 assert.equal(doc.control('proceed').disabled,false);
 doc.control('proceed').onclick();
 assert.equal(await result,'proceed');
 const download=confirmRotaryOutput(machine,false,en,doc,index);
 assert.equal(doc.control('ddcs-ack').checked,false);
 assert.equal(doc.control('proceed').disabled,true);
 assert.equal(doc.control('proceed').textContent,en('ddcsDownload'));
 doc.getElementById('rotary-output-confirm').close();
 assert.equal(await download,'cancel');
});

test('Expert keeps example acknowledgement separate and retains cancel, review and hard blocks',async()=>{
 const doc=outputDocument(),example={...machine,rotaryA:{...machine.rotaryA,exampleHardware:true}};
 const expert={...index,postProcessor:'ddcsexpert',letter:'A',reverse:false,angles:[-180,-5]};
 const result=confirmRotaryOutput(example,false,en,doc,expert);
 assert.match(doc.control('ddcs-data').textContent,/-180° … 0°.*\+A \(\+Y → \+Z\)/);
 assert.match(doc.control('ddcs-params').textContent,/#443=A.*#449=Rotation.*#60=.*#72=.*#230=No Action/);
 assert.equal(doc.control('ack-text').textContent,en('exampleAck'));
 doc.check('ack');
 assert.equal(doc.control('proceed').disabled,true);
 doc.check('ddcs-ack');
 assert.equal(doc.control('proceed').disabled,false);
 doc.check('ack',false);
 assert.equal(doc.control('proceed').disabled,true);
 doc.control('review').onclick();
 assert.equal(await result,'review');
 const missing=confirmRotaryOutput({},true,en,doc,expert);
 assert.ok(doc.control('ddcs-ack')&&doc.control('ack'));
 doc.control('cancel').onclick();
 assert.equal(await missing,'cancel');
 await assert.rejects(confirmRotaryOutput({...example,holderLength:null},false,en,doc,expert),/holder/);
 assert.equal(doc.getElementById('rotary-output-confirm'),null);
 const other=confirmRotaryOutput(example,false,en,doc);
 assert.equal(doc.control('ddcs-ack'),undefined);
 doc.check('ack');
 doc.control('proceed').onclick();
 assert.equal(await other,'proceed');
});

test('DDCS confirmation is localized in all eight interface languages',()=>{
 for(const key of ['ddcsTitle','ddcsRange','ddcsSafe','ddcsWait','ddcsSettings','ddcsAck','ddcsPreview','ddcsDownload']){
  assert.ok(en(key));
  for(const lang of ['pt','es','de','it','fr','ru','tr']){
   const label=rotaryGuardText(key,lang);
   assert.ok(label&&label!==en(key),lang+' '+key);
   if(key==='ddcsSettings')assert.match(label,/G0.*M30/);
  }
 }
});
