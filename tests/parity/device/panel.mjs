// @ts-check
// P15. Read the static panel copy from the frozen app without booting it or loading the SDK.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import {SPACEMOUSE_ATTRIBUTION} from '../../../src/ui/spacemouse.js';

async function panelSources(){
 const app=await readFile(new URL('../../../src/app/app.js',import.meta.url),'utf8');
 const markup=/panel\.innerHTML='(<h3>Mouse espacial<\/h3>[^']+)'/.exec(app);
 const manual=/\$\('spacemouse-auto-status'\)\.textContent='([^']+)'/.exec(app);
 assert.ok(markup);
 assert.ok(manual);
 const sources=markup[1].split(/<[^>]+>/).map(text=>text.trim()).filter(Boolean);
 assert.equal(sources.length,9);
 sources.splice(3,0,manual[1]);
 sources.splice(9,0,SPACEMOUSE_ATTRIBUTION);
 return sources;
}

export async function panels(rows){
 const prompt=rows.find(row=>row.id==='web-prompt');
 const panel=rows.find(row=>row.id==='web-panel');
 assert.ok(prompt);
 assert.ok(panel);
 const {input,expected}=prompt;
 assert.deepEqual(input.events,['start','connect','opened','created','move','disconnect']);
 assert.deepEqual(panel.input,{...input,events:[...input.events,'on','off']});
 assert.deepEqual(panel.expected.slice(0,expected.length),expected);
 const sources=await panelSources();
 const states=new Map();
 for(const {input,expected} of rows){
  for(const [i,state] of expected.entries()){
   if(!states.has(state.message)){
    const request={case:{...input,events:input.events.slice(0,i)}};
    states.set(state.message,{request,state});
   }
  }
 }
 assert.equal(states.size,12);
 assert.equal(INTERFACE_LANGUAGES.length,10);
 return INTERFACE_LANGUAGES.map(code=>{
  const text=source=>translateText(source,code);
  const labels=sources.map(text);
  const step=(key,expected)=>({key,expected,text:text(expected.message)});
  const steps=['initial',...input.events].map((key,index)=>step(key,expected[index]));
  // Disclosure and the local license link do not send any driver commands.
  const move=expected[input.events.indexOf('move')+1];
  steps.splice(input.events.indexOf('disconnect')+1,0,step('credits',move),step('license',move),step('credits',move));
  for(const state of panel.expected.slice(expected.length))steps.push(step('auto',state));
  assert.equal(steps.length,12);
  const announcements=Array.from(states.values(),({request,state})=>({
   request,text:text(state.message),notice:state.manual?labels[3]:null
  }));
  return {code,input,labels,steps,announcements};
 });
}
