import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {seoRules as fr} from '../packages/core/rules.js';
import {seoRules as en} from '../packages/core/en/rules.js';

for(const [locale,rules] of [['fr',fr],['en',en]]){
  test('structured indexability evidence '+locale,()=>{
    const run=(html,headers=[])=>rules.find(r=>r.id==='seo-indexability-details').run(documentModel(html,'https://example.com/'),{response:{statusCode:200,responseHeaders:headers}});
    const result=run('<meta name="Googlebot" content="NOINDEX,NOFOLLOW"><meta name="robots" content="index,follow">',[
      {name:'X-Robots-Tag',value:'GPTBot: noindex,nofollow'},
      {name:'X-Robots-Tag',value:'Googlebot: max-snippet: 0,noindex'},
      {name:'X-Robots-Tag',value:'nofollow'}
    ]);
    assert.equal(result.score,null);
    assert.ok(result.items.every(r=>['*','googlebot'].includes(r.agent)));
    assert.ok(result.items.every(r=>r.relatedNativeAudit==='is-crawlable'));
    assert.ok(result.items.some(r=>r.agent==='googlebot'&&r.noindex&&r.nofollow&&r.directiveTokens.includes('noindex')));
    assert.ok(result.items.some(r=>r.agent==='googlebot'&&r.origin==='X-Robots-Tag'&&r.noindex));
    assert.ok(result.items.some(r=>r.agent==='*'&&r.origin==='X-Robots-Tag'&&r.nofollow&&!r.noindex));
    assert.equal(run('',[{name:'X-Robots-Tag',value:'GPTBot: noindex,nofollow'}]).notApplicable,true);
    assert.equal(run('<meta name="robots" content="noindex,nofollow">').notApplicable,true);
    const none=run('<meta name="googlebot" content="none">').items[0];
    assert.equal(none.noindex,true);
    assert.equal(none.nofollow,true);
  });
}
