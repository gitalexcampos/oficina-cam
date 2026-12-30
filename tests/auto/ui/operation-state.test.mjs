import assert from 'node:assert/strict';
import {test} from 'node:test';
import {operationState} from '../../../src/ui/operation-state.js';

test('a calculated badge requires a current, approved, unmodified operation',()=>{
 const result={paths:[{}]};
 const state=(entry,options={})=>operationState(entry,{approved:()=>true,...options});
 assert.equal(state({}),'pending');
 assert.equal(state({result}),'ready');
 assert.equal(state({result},{approved:()=>false}),'stale');
 assert.equal(state({staleReason:'stock'}),'stale');
 assert.equal(state({result},{edited:true}),'dirty');
 assert.equal(state({result},{running:true}),'calculating');
 assert.equal(state({result,needsAreaReview:true}),'review');
 assert.equal(state({result,collisionBlocked:true}),'collision');
 assert.equal(state({calculationFailure:'bad',staleReason:'bad'}),'error');
});
