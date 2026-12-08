import test from 'node:test';import assert from 'node:assert/strict';
import {SaveQueue,decodeKey,csvCell} from '../src/core.mjs';
test('field routing separates task, node and case data',()=>{
 assert.deepEqual(decodeKey('check-transfer-5a-0'),{kind:'task',id:'transfer-5a-0',field:'checked'});
 assert.deepEqual(decodeKey('field-owner-new-1'),{kind:'node',id:'new-1',field:'owner'});
 assert.deepEqual(decodeKey('date-staydate'),{kind:'case',id:'staydate',field:'value'});
});
test('failed save stays pending and never reports success',async()=>{
 const q=new SaveQueue(async()=>{throw Error('offline')});q.put('new-1','已完成');await assert.rejects(q.flush());assert.equal(q.size,1);
});
test('edit made during save remains pending until separately acknowledged',async()=>{
 let release;const writes=[];const q=new SaveQueue(async(k,v)=>{writes.push(v);if(writes.length===1)await new Promise(r=>release=r)});
 q.put('new-1','进行中');const p=q.flush();q.put('new-1','已完成');release();await p;assert.equal(q.size,1);await q.flush();assert.equal(q.size,0);assert.deepEqual(writes,['进行中','已完成']);
});
test('independent tasks are saved separately',async()=>{const calls=[];const q=new SaveQueue(async(k,v)=>calls.push([k,v]));q.put('check-new-1-0',true);q.put('check-new-1-1',true);await q.flush();assert.equal(calls.length,2);assert.equal(q.size,0)});
test('CSV prevents spreadsheet formula execution',()=>{assert.equal(csvCell('=1+1'),'"\'=1+1"');assert.equal(csvCell('a"b'),'"a""b"')});
