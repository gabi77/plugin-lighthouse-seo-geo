import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {questionSections,questionMarkup,sharedQuestionSections} from '../packages/core/aeo.js';
import {makeAeoAudit} from '../packages/core/aeo-audits.js';

const url='https://example.com/';
const model=html=>documentModel(html,url);
const question=(name,answer)=>({'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text:answer}});
const markup=(type,mainEntity)=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':type,mainEntity})+'</script>';
const body='<main><h2>Quel prix ?</h2><p>Le prix est de 20 euros.</p><h2>Où ?</h2><p>À Paris.</p></main>';
test('question sections exclude navigation, hidden nodes and unrelated sections',()=>{
 const {sections}=questionSections(model('<nav><h2>Contact ?</h2></nav><main><h2>Quel prix ?</h2><p hidden>99 euros</p><p>20 euros.</p><section><h2>Où ?</h2><p>Paris.</p></section></main>'));
 assert.deepEqual(sections.map(s=>s.question),['Quel prix ?','Où ?']);
 assert.equal(sections[0].answer,'20 euros.');
 assert.equal(sections[1].answer,'Paris.');
});
test('FAQ comparison requires the passage in its own question section',()=>{
 const m=model(markup('FAQPage',[question('Quel prix ?','20 euros'),question('Où ?','20 euros')])+body);
 const result=questionMarkup(m,'FAQPage');
 assert.equal(result.items.length,2);
 assert.deepEqual(result.items.map(x=>x.matched),[true,false]);
});
test('ambiguous questions and unsupported JSON-LD contexts are not validated',()=>{
 // Use a single main with duplicate questions to test ambiguity.
 const m=model(markup('FAQPage',question('Quel prix ?','20 euros'))+body.replace('</main>','<h2>Quel prix ?</h2><p>20 euros</p></main>'));
 assert.equal(questionMarkup(m,'FAQPage').items[0].ambiguous,true);
 assert.equal(questionMarkup(m,'FAQPage').items[0].matched,false);
 const unsupported=model(markup('FAQPage',question('Quel prix ?','20 euros')).replace('https://schema.org','https://example.com/context')+body);
 assert.equal(questionMarkup(unsupported,'FAQPage').unverified,1);
});
test('QAPage separates accepted and suggested answers without matching substrings in words',()=>{
 const q=question('Quel prix ?','20 euros');q.suggestedAnswer=[{'@type':'Answer',text:'eu'},{'@type':'Answer',text:'Le prix est de 20 euros.'}];
 const m=model(markup('QAPage',q)+body);
 assert.deepEqual(questionMarkup(m,'QAPage').items.map(x=>[x.kind,x.matched]),[['acceptedAnswer',true],['suggestedAnswer',false],['suggestedAnswer',true]]);
});
test('bilingual AEO audits have informative mode and optional schema',async()=>{
 for(const lang of ['fr','en-US']){
   const audit=makeAeoAudit('aeo-faq-consistency');
   assert.equal(audit.meta.scoreDisplayMode,'informative');
   const artifacts={MainDocumentContent:body,URL:{finalDisplayedUrl:url},settings:{locale:lang}};
   const absent=await audit.audit(artifacts,{settings:{locale:lang}});
   assert.equal(absent.notApplicable,true);
   const present=await audit.audit({...artifacts,MainDocumentContent:markup('FAQPage',question('Quel prix ?','20 euros'))+body},{settings:{locale:lang}});
   assert.equal(present.score,null);
   assert.equal(present.details.items[0].priorityCode,'info');
 }
});

test('structured AEO evidence is independent of locale and includes a structural selector',async()=>{
 const answer='Long answer '.repeat(40).trim();
 const html='<main><h2>Question ?</h2><p>'+answer+'</p></main>';
 for(const locale of ['fr','en-US']){
   const audit=makeAeoAudit('aeo-question-sections');
   const result=await audit.audit({MainDocumentContent:html,URL:{finalDisplayedUrl:url},settings:{locale}},{settings:{locale}});
   const row=result.details.items[0];
   assert.equal(row.question,'Question ?');
   assert.equal(row.answer,answer);
   assert.ok(row.answerExcerpt.length<row.answer.length);
   assert.equal(row.matchType,'candidate');
   assert.equal(row.sourceType,'HTML');
   assert.match(row.selector,/main:nth-of-type\(1\) > h2:nth-of-type\(1\)$/);
 }
});

test('FAQ reports matching pairs as a count and only details unmatched pairs',async()=>{
 const audit=makeAeoAudit('aeo-faq-consistency');
 const html=markup('FAQPage',[question('Quel prix ?','20 euros'),question('Où ?','20 euros')])+body;
 const result=await audit.audit({MainDocumentContent:html,URL:{finalDisplayedUrl:url},settings:{locale:'fr'}},{settings:{locale:'fr'}});
 assert.equal(result.details.items.length,2);
 assert.equal(result.details.items[0].matchedCount,1);
 assert.equal(result.details.items[1].question,'Où ?');
 assert.equal(result.details.items[1].matchType,'unmatched');
});

test('shared AEO sections are extracted once per immutable model and isolated from callers',()=>{
  const m=model(body);
  const originalAll=m.all;
  let calls=0;
  m.all=tag=>{calls++;return originalAll(tag);};
  const first=sharedQuestionSections(m);
  const afterFirst=calls;
  assert.ok(afterFirst>0);
  first.sections[0].answer='mutated';
  const second=sharedQuestionSections(m);
  assert.equal(calls,afterFirst);
  assert.equal(second.sections[0].answer,'Le prix est de 20 euros.');
  assert.deepEqual(second,questionSections(m));
  const other=model('<main><h2>Other?</h2><p>Different.</p></main>');
  assert.equal(sharedQuestionSections(other).sections[0].question,'Other?');
});

test('indexed matching preserves normalized ambiguity and explicit section overrides',()=>{
  const m=model(markup('FAQPage',question('Quel prix ?','20 euros'))+body);
  const sections=questionSections(m);
  assert.deepEqual(questionMarkup(m,'FAQPage'),questionMarkup(m,'FAQPage',sections));
  const override={...sections,sections:[...sections.sections,{...sections.sections[0],question:'QUEL PRIX ?'}]};
  const result=questionMarkup(m,'FAQPage',override);
  assert.equal(result.items[0].ambiguous,true);
  assert.equal(result.items[0].matched,false);
  assert.equal(questionMarkup(m,'FAQPage').items[0].matched,true);
});

test('three localized AEO audits share extraction without cross-navigation stale results',async()=>{
  const html=markup('FAQPage',question('Quel prix ?','20 euros'))+markup('QAPage',question('Où ?','Paris'))+body;
  const URL={finalDisplayedUrl:url};
  const ids=['aeo-question-sections','aeo-faq-consistency','aeo-qa-consistency'];
  for(const locale of ['fr','en-US']){
    const artifacts={MainDocumentContent:html,URL,settings:{locale}};
    for(const id of ids){
      const audit=makeAeoAudit(id);
      const shared=await audit.audit(artifacts,{settings:{locale}});
      const fresh=await audit.audit({...artifacts,URL:{...URL}},{settings:{locale}});
      assert.deepEqual(shared,fresh,id);
    }
  }
  const audit=makeAeoAudit(ids[0]);
  const changed=await audit.audit({MainDocumentContent:'<main><h2>Other?</h2><p>Different.</p></main>',URL,settings:{locale:'en-US'}},{settings:{locale:'en-US'}});
  assert.equal(changed.details.items[0].question,'Other?');
});

test('AEO source lines identify initial HTML questions, not JSON-LD declarations',async()=>{
  const questionHtml='<main>\n<h2>Quel prix ?</h2>\n<p>20 euros.</p>\n</main>';
  const cases=[
    ['aeo-question-sections',questionHtml,2],
    ['aeo-faq-consistency',markup('FAQPage',question('Quel prix ?','99 euros'))+'\n'+questionHtml,3],
    ['aeo-qa-consistency',markup('QAPage',question('Quel prix ?','20 euros'))+'\n'+questionHtml,3],
    ['aeo-faq-consistency',markup('FAQPage',question('Absent ?','99 euros'))+'\n'+questionHtml,null],
    ['aeo-qa-consistency',markup('QAPage',question('Quel prix ?','20 euros'))+'\n'+questionHtml.replace('</main>','<h2>Quel prix ?</h2><p>20 euros.</p></main>'),null],
    ['aeo-question-sections',body,1],
  ];
  for(const locale of ['fr','en-US'])for(const [id,html,line] of cases){
    const result=await makeAeoAudit(id).audit({MainDocumentContent:html,URL:{finalDisplayedUrl:url},settings:{locale}},{settings:{locale}});
    const row=result.details.items.find(item=>typeof item.question==='string');
    assert.ok(row,id);
    assert.equal(row.line,line,id);
    assert.equal(row.selector===null,line===null,id);
  }
});
