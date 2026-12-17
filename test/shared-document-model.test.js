import test from 'node:test';
import assert from 'node:assert/strict';
import * as fr from '../packages/core/document.js';
import * as en from '../packages/core/en/document.js';
import {sharedQuestionSections} from '../packages/core/aeo.js';

test('locale wrappers share the same immutable document model and invalidate on navigation or content changes',()=>{
  const URL={finalDisplayedUrl:'https://example.com/a'};
  const artifacts={URL,MainDocumentContent:'<main>\n<h2>Question ?</h2><p>Réponse.</p></main>'};
  const first=fr.modelForAudit(artifacts);
  assert.equal(first,en.modelForAudit(artifacts));
  assert.equal(fr.documentModel,en.documentModel);
  assert.deepEqual(sharedQuestionSections(first),sharedQuestionSections(en.modelForAudit(artifacts)));
  const node=first.all('h2')[0];
  assert.match(fr.location(node),/ligne 2/);
  assert.match(en.location(node),/line 2/);
  assert.deepEqual(fr.elementEvidence(node),en.elementEvidence(node));
  const other=fr.modelForAudit({...artifacts,MainDocumentContent:'<title>Other</title>'});
  assert.notEqual(other,first);
  URL.finalDisplayedUrl='https://example.com/b';
  assert.notEqual(en.modelForAudit(artifacts),first);
  assert.equal(en.modelForAudit(artifacts),fr.modelForAudit(artifacts));
});
test('robots origin labels remain localized over shared DOM',()=>{
  const model=fr.documentModel('<meta name="robots" content="noindex">','https://example.com/');
  const [a]=fr.directives(model),[b]=en.directives(model);
  assert.match(a.origin,/ligne 1/);
  assert.match(b.origin,/line 1/);
  assert.deepEqual(a.tokens,b.tokens);
});
