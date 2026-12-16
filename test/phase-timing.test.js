import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhaseTiming} from '../scripts/phase-timing.js';
test('disabled timing never reads clock',()=>{
  const t=createPhaseTiming(false,()=>{throw Error('clock read');});
  t.mark('setup');
  assert.equal(t.snapshot(),undefined);
});
test('phase durations are sequential and snapshots are independent',()=>{
  const ticks=[10,12,17,20];
  const t=createPhaseTiming(true,()=>ticks.shift());
  t.mark('setup');t.mark('lighthouse');
  const first=t.snapshot();
  assert.deepEqual(first,{schemaVersion:1,totalMs:7,phases:[{name:'setup',elapsedMs:2},{name:'lighthouse',elapsedMs:5}]});
  first.phases[0].elapsedMs=999;
  t.mark('chromeShutdown');
  assert.equal(t.snapshot().totalMs,10);
  assert.equal(t.snapshot().phases[0].elapsedMs,2);
});
