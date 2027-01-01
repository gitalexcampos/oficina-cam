// @ts-check
// TST-CC90A65E0D50. Check the Rust message keys and the original dynamic
// translator against the original writer, with only its time of day fixed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {savedProjectMessage} from '../../../src/projects/project-writer.js';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';

execFileSync('git',['diff','--quiet','fe9df17','--','src/projects/project-writer.js','src/i18n'],{windowsHide:true});
const source = readFileSync('native/project/src/recovery/writer.rs','utf8');
const lines = source.split('const STATUS_KEYS: [&str; 6] = [')[1].split('];')[0];
const keys = Array.from(lines.matchAll(/"([^"]+)"/g), match => match[1]);
assert.equal(keys.length,6);
assert.equal(INTERFACE_LANGUAGES.length,10);
const clock = Date.prototype.toLocaleTimeString;
const time = '19:05:43';
let checks = 0;
try {
  Date.prototype.toLocaleTimeString = () => time;
  for (const language of INTERFACE_LANGUAGES) {
    const text = key => translateText(key,language);
    const [automatic,manual,warning,local,retry,download] = keys.map(text);
    const cases = [
      [{fileSaved:true},true,automatic+' · '+time],
      [{fileSaved:true},false,manual+' · '+time],
      [{fileSaved:true,recoveryError:Error()},false,manual+' · '+time+' · '+warning],
      [{fileSaved:false},true,local+' · '+time+'. '+download],
      [{fileSaved:false,fileError:Error()},true,local+' · '+time+'. '+retry],
    ];
    for (const [status,auto,expected] of cases) {
      assert.equal(text(savedProjectMessage(status,auto)),expected,language);
      checks++;
    }
  }
} finally {
  Date.prototype.toLocaleTimeString = clock;
}
console.log({keys:keys.length,languages:INTERFACE_LANGUAGES.length,checks});
