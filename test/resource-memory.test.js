import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMemoryKiB,summarizeMemory,createMemoryAccumulator,readTreeMemory,readCgroupMemory} from '../scripts/resource-memory.js';
test('parse Pss precisely; absent, malformed and zero are distinct',()=>{
 assert.equal(parseMemoryKiB('Rss: 100 kB\nPss: 42 kB\nPss_Dirty: 3 kB','Pss'),42);
 assert.equal(parseMemoryKiB('Pss: 0 kB','Pss'),0);
 assert.equal(parseMemoryKiB('Pss_Dirty: 3 kB','Pss'),null);
 assert.equal(parseMemoryKiB('Pss: 2 MB','Pss'),null);
});
test('PSS sum requires full coverage; keep RSS independent',()=>{
 assert.deepEqual(summarizeMemory([{pssKiB:10,rssKiB:50},{pssKiB:20,rssKiB:70}]),{rssKiB:120,pssKiB:30,rootPssKiB:10,descendantPssKiB:20,processes:2,pssReadable:2});
 const partial=summarizeMemory([{pssKiB:10,rssKiB:50},{pssKiB:null,rssKiB:70}]);
 assert.equal(partial.pssKiB,null);assert.equal(partial.descendantPssKiB,null);assert.equal(partial.rssKiB,120);
});
test('track peaks and same-sample breakdown; ignore incomplete PSS',()=>{
 const a=createMemoryAccumulator();
 a.add('start',summarizeMemory([{pssKiB:10,rssKiB:100}]));
 a.add('chrome',summarizeMemory([{pssKiB:20,rssKiB:40},{pssKiB:30,rssKiB:70}]));
 a.add('chrome',summarizeMemory([{pssKiB:200,rssKiB:300},{pssKiB:null,rssKiB:500}]));
 const s=a.snapshot();
 assert.equal(s.samples,3);assert.equal(s.completePssSamples,2);assert.equal(s.peakPssKiB,50);assert.equal(s.peakRssKiB,800);
 assert.deepEqual(s.peakPssBreakdown,{rootPssKiB:20,descendantPssKiB:30,processes:2,phase:'chrome'});
 assert.equal(s.phases.chrome.completePssSamples,1);
});
test('live process memory and cgroup are nullable and nonnegative',()=>{
 const tree=readTreeMemory(process.pid);
 if(process.platform==='linux'){assert.ok(tree);assert.ok(tree.processes>=1);}
 else assert.equal(tree,null);
 if(tree?.pssKiB!=null)assert.ok(tree.pssKiB>=0);
 const c=readCgroupMemory();
 if(c){assert.match(c.scope,/not verified/);if(c.currentBytes!==null)assert.ok(c.currentBytes>=0);}
});
