import test from 'node:test';
import assert from 'node:assert/strict';
import {parseProcessStat,collectDescendants,startProcessTreeSampler} from '../scripts/process-tree-sampler.js';
test('parse Linux process names with spaces and closing parentheses',()=>{
 const fields=Array(22).fill('0');fields[0]='S';fields[1]='10';fields[11]='12';fields[12]='3';fields[19]='99';
 assert.deepEqual(parseProcessStat('42 (chrome ) worker) '+fields.join(' ')),{pid:42,ppid:10,cpuTicks:15,start:'99'});
});
test('select only descendants, including nested browser processes',()=>{
 const p=[{pid:1,ppid:0},{pid:2,ppid:1},{pid:3,ppid:2},{pid:4,ppid:1},{pid:5,ppid:4}];
 assert.deepEqual(collectDescendants(p,2).map(x=>x.pid),[3]);
});
test('sampler stops and returns explicit platform coverage',()=>{
 const sampler=startProcessTreeSampler(process.pid);sampler.stop();const r=sampler.snapshot();
 assert.ok(['sampled','unavailable'].includes(r.status));
 if(r.status==='sampled'){assert.ok(r.samples>=1);assert.ok(r.peakTreeRssKiB>=0);}
});
