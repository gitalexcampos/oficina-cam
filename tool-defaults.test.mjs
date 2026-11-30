import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,defaultLibraryTools,seedDefaultTools,readToolLibrary,saveLibraryTool,deleteLibraryTool,validateLibraryTool,serializeToolLibrary,importToolLibrary} from './dist/tool-library.js';
import {validateTaper} from './dist/cutter.js';

const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};
const fresh=memory();assert.deepEqual(readToolLibrary(fresh),[]);
const presets=seedDefaultTools(fresh);
assert.deepEqual(presets.map(t=>[t.tool,t.diameter,t.flute]),[['flat',4,15],['ball',4,12],['tapered-ball',1,20]]);
assert.deepEqual(presets.map(t=>t.toolNumber),[1,2,3]);
const cone=presets[2];assert.equal(cone.taperAngle,4.18);validateTaper(cone);
assert.match(cone.notes,/4,18/);
const firstRaw=fresh.getItem(TOOL_LIBRARY_KEY);seedDefaultTools(fresh);assert.equal(fresh.getItem(TOOL_LIBRARY_KEY),firstRaw);
const changed=saveLibraryTool(fresh,{...presets[0],name:'Minha fresa',flute:14},presets[0]);
deleteLibraryTool(fresh,presets[1]);const editedRaw=fresh.getItem(TOOL_LIBRARY_KEY);
seedDefaultTools(fresh);assert.equal(fresh.getItem(TOOL_LIBRARY_KEY),editedRaw,'reload must preserve edits and removals');
assert.equal(readToolLibrary(fresh).find(t=>t.id===changed.id).flute,14);

const existing=memory(),old=saveLibraryTool(existing,{...presets[0],name:'Fresa já cadastrada',diameter:6,toolNumber:1});
const merged=seedDefaultTools(existing);assert.deepEqual(merged.find(t=>t.id===old.id),old);
assert.equal(new Set(merged.map(t=>t.toolNumber)).size,4);assert.equal(merged.find(t=>t.id===presets[0].id).toolNumber,2);
const equivalent=memory(),matching=saveLibraryTool(equivalent,{...presets[0],name:'Reta do usuário',toolNumber:27});
assert.equal(seedDefaultTools(equivalent).length,3);assert.deepEqual(readToolLibrary(equivalent).find(t=>t.id===matching.id),matching);

const retry=memory();let failMarker=true;
const interrupted={getItem:retry.getItem,setItem:(key,value)=>{if(key===TOOL_DEFAULTS_KEY&&failMarker)throw Error('Marker quota');retry.setItem(key,value);}};
assert.throws(()=>seedDefaultTools(interrupted),/Marker quota/);assert.equal(readToolLibrary(retry).length,3);
failMarker=false;assert.equal(seedDefaultTools(interrupted).length,3,'retry after a marker failure must not duplicate tools');
const denied=memory();assert.throws(()=>seedDefaultTools({getItem:denied.getItem,setItem:()=>{throw Error('Quota');}}),/Quota/);
assert.equal(denied.getItem(TOOL_LIBRARY_KEY),null);assert.equal(denied.getItem(TOOL_DEFAULTS_KEY),null);
const corrupt=memory();corrupt.setItem(TOOL_LIBRARY_KEY,'invalid');assert.throws(()=>seedDefaultTools(corrupt),/JSON/);
assert.equal(corrupt.getItem(TOOL_LIBRARY_KEY),'invalid');assert.equal(corrupt.getItem(TOOL_DEFAULTS_KEY),null);

const restored=memory();importToolLibrary(restored,serializeToolLibrary(presets));assert.deepEqual(readToolLibrary(restored),presets);
assert.equal(readToolLibrary(restored)[2].taperAngle,4.18);
for(const taperAngle of [null,0,NaN,46])assert.throws(()=>validateLibraryTool({...cone,taperAngle}));
const copy=defaultLibraryTools();copy[0].diameter=99;assert.equal(defaultLibraryTools()[0].diameter,4);
const html=fs.readFileSync('dist/index.html','utf8');
assert.match(html,/<option value="flat" selected>/);assert.match(html,/id="diameter" type="number" value="4"/);assert.match(html,/id="flute" type="number" value="15"/);
console.log('PASS: requested defaults and cone angle, non-destructive persistent seeding, occupied T numbers, edits/deletions, retry/quota/corrupt storage and backup round trip.');
