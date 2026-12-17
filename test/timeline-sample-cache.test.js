import test from 'node:test';
import assert from 'node:assert/strict';
import {observeFields} from '../gatherers/geo-field-observer.js';

test('timeline reuses selector and node evidence only within a synchronous sample',()=>{
 const original=Object.fromEntries(['window','document','performance','setInterval','clearInterval'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 let tick,now=100,queries=0,reads=0,visible=false;
 const node={id:'',closest:()=>null,checkVisibility:()=>visible,get innerText(){reads++;return 'Example 12';}};
 const root={querySelectorAll:()=>{queries++;return [node];}};
 const doc={querySelector:()=>root,querySelectorAll:()=>[],addEventListener(){},removeEventListener(){}};
 const win={};win.top=win;
 const values={window:win,document:doc,performance:{now:()=>now,getEntriesByType:()=>[]},setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{}};
 try{
  for(const [k,v] of Object.entries(values))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
  observeFields({title:[{tag:'p'}],price:[{tag:'p'}]});
  tick();assert.equal(queries,1);assert.equal(reads,0);
  now=300;visible=true;tick();assert.equal(queries,2);assert.equal(reads,1);
  now=8000;tick();
  const result=win.__lhGeoReadFields();
  assert.equal(result.fields.observed.title.time,300);
  assert.equal(result.fields.observed.price.value,'Example 12');
  assert.equal(result.fields.endedAt,8000);
 }finally{
  for(const [k,d] of Object.entries(original)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
 }
});
