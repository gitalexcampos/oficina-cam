// @ts-check
// Extract the legacy catalog (texts and nominal geometry, never computed proposals or imported records).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as lib from '../../src/tools/tool-library.js';
import {threadToolDefaults} from '../../src/tools/thread-mill.js';
import {tapToolDefaults} from '../../src/tools/tap-tool.js';
import {PRESET_OPERATION_NAMES} from '../../src/tools/preset-library.js';

execFileSync('git',['diff','--exit-code','fe9df17','--','src/tools']);
const words={};
const source=fs.readFileSync('src/tools/fusion-library-text.js','utf8');
for(const [,key,strings] of source.matchAll(/^ (\w+):\{([^}]+)}/gm)){
 const entries=Object.fromEntries(Array.from(strings.matchAll(/'([\w-]+)':("(?:[^"\\]|\\.)*")/g),m=>[m[1],JSON.parse(m[2])]));
 assert.equal(Object.keys(entries).length,10);
 words[key]=entries;
}
assert(words.restore);
const tools=['LibraryTools','DrillingTools','VBits','UndercutTools','SpecialMills','RoundoverTools',
 'BarrelTools','ThreadMills','Taps','ImperialTools'].flatMap(s=>lib['default'+s]());
assert.equal(tools.length,29);
const operations=PRESET_OPERATION_NAMES;
const data={tools,threadToolDefaults,tapToolDefaults,operations,words};
const filename='native/project/src/tooling/catalog.json';
const json=JSON.stringify(data,null,2)+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(filename,json);
else assert.equal(fs.readFileSync(filename,'utf8').replaceAll('\r\n','\n'),json);
