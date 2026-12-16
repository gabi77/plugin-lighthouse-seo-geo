// Sequential wall-clock measurements; not CPU time or Chrome memory.
export function createPhaseTiming(enabled=false, now=()=>performance.now()){
  const start=enabled?now():0;
  let previous=start;
  const phases=[];
  return {
    mark(name){
      if(!enabled)return;
      const end=now();
      phases.push({name,elapsedMs:end-previous});
      previous=end;
    },
    snapshot(){
      return enabled?{schemaVersion:1,totalMs:previous-start,phases:phases.map(p=>({...p}))}:undefined;
    }
  };
}
