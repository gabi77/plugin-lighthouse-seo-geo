import {coverageRegistry} from '../packages/core/coverage-registry.js';

// Lighthouse timing entries may be nested or overlap. Report individual durations,
// never sum them into an exclusive wall-clock breakdown.
export function lighthouseTiming(lhr) {
  const entries=lhr?.timing?.entries;
  if(!Array.isArray(entries))return {status:'unavailable',entries:[],customAudits:[]};
  const valid=entries.filter(e=>typeof e?.name==='string'&&Number.isFinite(e.duration)&&e.duration>=0)
    .map(e=>({name:e.name,durationMs:e.duration,...(Number.isFinite(e.startTime)?{startMs:e.startTime}:{})}));
  const customAudits=valid.flatMap(entry=>{
    const id=entry.name.startsWith('lh:audit:')?entry.name.slice('lh:audit:'.length):null;
    return id&&Object.hasOwn(coverageRegistry,id)?[{id,owner:coverageRegistry[id].owner,durationMs:entry.durationMs}]:[];
  });
  return {status:valid.length?'observed':'unavailable',entries:valid,customAudits};
}
