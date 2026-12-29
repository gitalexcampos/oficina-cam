import {readRegularFile} from '../security/read-regular-file.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const languages=['de','es','fr','it','pl','pt','tr'];

// The manifest embedded in each binary is the authority for the bytes served
// by the release. Never accept an extra locale, a symlink or another version.
export function verifyManuals(expected, actual, version, directory){
 assert.equal(expected.version,version,'manual version');
 assert.deepEqual(Object.keys(expected.editions).sort(),languages,'manual languages');
 assert.deepEqual(actual,expected,'manual content differs across builds');
 const checks=[];
 for(const language of languages){
  const {bytes,sha256}=expected.editions[language],name='manual-'+language+'.html';
  assert.ok(Number.isSafeInteger(bytes)&&bytes>0&&bytes<=24*1024*1024&&/^[0-9a-f]{64}$/.test(sha256),name);
  if(directory){
   const data=readRegularFile(path.join(directory,name),bytes);
   assert.equal(data.length,bytes,'manual length: '+name);
   assert.equal(createHash('sha256').update(data).digest('hex'),sha256,name);
  }
  checks.push({name,sha256});
 }
 return checks;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
 const [source,local,assets]=process.argv.slice(2);
 console.log(verifyManuals(read(source),read(local),read('package.json').version,assets));
}
