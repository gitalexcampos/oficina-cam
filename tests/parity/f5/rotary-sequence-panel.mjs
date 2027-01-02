// @ts-check
// P33. Actions and answers recorded from the frozen application. Regenerate
// with rotary-sequence-reference.mjs. No expected value comes from Rust.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export async function scenarios(){
 const file=new URL('./rotary-sequence.json',import.meta.url);
 const {reference,rows}=JSON.parse(readFileSync(file,'utf8'));
 assert.equal(reference,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 return rows;
}
