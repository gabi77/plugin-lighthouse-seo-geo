import test from 'node:test';
import assert from 'node:assert/strict';
import {webMcpDeclarationDrift} from '../packages/core/webmcp-declaration-drift.js';
import {findingsReport} from '../scripts/findings.js';

const form=(name,description)=>({webMcpToolname:name,webMcpTooldescription:description});
const artifacts=(html,forms,supported=true)=>({MainDocumentContent:html,Inputs:{forms},WebMCP:{isSupported:supported}});
test('WebMCP declaration comparison distinguishes static-only, rendered-only and changed descriptions',()=>{
  const result=webMcpDeclarationDrift(artifacts(
    '<form toolname="old" tooldescription="Old"></form><form toolname="changed" tooldescription="Before"></form><form toolname="stable" tooldescription="Same"></form>',
    [form('new','New'),form('changed','After'),form('stable','Same')]
  ));
  assert.equal(result.status,'compared');
  assert.deepEqual(result.changes,[{name:'old',kind:'initial-only'},{name:'changed',kind:'description-different'},{name:'new',kind:'rendered-only'}]);
  assert.equal(result.toolExecutionPerformed,false);
  assert.equal(result.browserWebMcpSupported,true);
});
test('WebMCP duplicate names remain ambiguous, not inferred matches or native validation errors',()=>{
  const result=webMcpDeclarationDrift(artifacts('<form toolname="duplicate"></form><form toolname="duplicate"></form>',[form('duplicate','')]));
  assert.equal(result.status,'partial');
  assert.equal(result.ambiguousNames,1);
  assert.deepEqual(result.changes,[]);
});
test('WebMCP ordinary forms, templates and comments do not count as initial declarations',()=>{
  const result=webMcpDeclarationDrift(artifacts('<form></form><template><form toolname="inert"></form></template><!-- <form toolname="comment"> -->',[form(null,null)],false));
  assert.equal(result.status,'not-applicable');
  assert.equal(result.browserWebMcpSupported,false);
});
test('WebMCP missing collection never becomes a negative finding',()=>{
  const result=webMcpDeclarationDrift({MainDocumentContent:'<form toolname="search"></form>'});
  assert.equal(result.status,'unverified');
  assert.deepEqual(result.reasons,['rendered-forms-unavailable']);
  assert.deepEqual(result.changes,[]);
  assert.equal(result.browserWebMcpSupported,null);
});
test('WebMCP bounded collection never compares a truncated declaration set',()=>{
  const result=webMcpDeclarationDrift(artifacts(Array.from({length:101},(_,i)=>'<form toolname="t'+i+'"></form>').join(''),[]));
  assert.equal(result.status,'unverified');
  assert.deepEqual(result.reasons,['initial-declaration-limit']);
  assert.deepEqual(result.changes,[]);
});
test('WebMCP comparison stays outside native and custom scores',()=>{
  const lhr={audits:{'webmcp-registered-tools':{id:'webmcp-registered-tools',score:1,scoreDisplayMode:'informative'}},lighthouseVersion:'13.6.0'};
  const report=findingsReport(lhr,artifacts('<form toolname="search"></form>',[form('search','')],false));
  assert.equal(report.audits.length,0);
  assert.equal(report.webMcpObservation.status,'compared');
  assert.equal(report.webMcpObservation.browserWebMcpSupported,false);
  assert.deepEqual(report.webMcpObservation.changes,[]);
  assert.ok(report.nativeAgenticReferences.some(x=>x.id==='webmcp-registered-tools'&&x.available));
  assert.equal(lhr.audits['webmcp-registered-tools'].score,1);
});
