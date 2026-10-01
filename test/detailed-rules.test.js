import test from 'node:test';
import assert from 'node:assert/strict';
import {documentModel} from '../packages/core/document.js';
import {detailedSeoRules, httpLinks} from '../packages/core/detailed-rules.js';
const url = 'https://www.lemonde.fr/test';
const response = {url, statusCode: 200, responseHeaders: []};
const run = (id, html, r = response) => detailedSeoRules.find(x => x.id === id).run(documentModel(html, url), {response: r});
const ld = value => `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
const schema = value => ld({'@context': 'https://schema.org', ...value});
const product = offers => schema({'@type': 'Product', name: 'Objet', offers});

test('Canonical HTTP: comma inside URI and title does not split a link', () => {
  const headers = [{name: 'Link', value: '<https://www.lemonde.fr/a,b>; title="a,b"; rel="canonical", <https://cdn.example.com>; rel=preconnect'}];
  assert.equal(httpLinks(headers).length, 2);
  assert.equal(httpLinks(headers)[0].href, 'https://www.lemonde.fr/a,b');
});
test('Canonical HTML/HTTP: conflicting targets fail; same target and HTTP-only pass', () => {
  const headers = [{name: 'Link', value: `<${url}>; rel="canonical"`}];
  assert.equal(run('seo-canonical-http-consistency', `<link rel="canonical" href="${url}">`, {...response, responseHeaders: headers}).score, 1);
  assert.equal(run('seo-canonical-http-consistency', '<link rel="canonical" href="/other">', {...response, responseHeaders: headers}).score, 0);
  assert.equal(run('seo-canonical-http-consistency', '', {...response, responseHeaders: headers}).score, 1);
  assert.equal(run('seo-canonical-http-consistency', '', undefined).notApplicable, true);
  assert.equal(run('seo-canonical-http-consistency', '', null).displayValue, 'Non vérifié');
});
test('Canonical relative is recommended to change, body placement is invalid', () => {
  assert.equal(run('seo-canonical-placement', '<head><link rel="canonical" href="/test"></head>').score, 1);
  assert.equal(run('seo-canonical-placement', '<body><link rel="canonical" href="/test"></body>').score, 0);
});
test('Robots conflicts: header+HTML and none alias, no unrelated agent leakage', () => {
  const r = {...response, responseHeaders: [{name:'X-Robots-Tag',value:'noindex'}]};
  assert.equal(run('seo-robots-conflicts', '<meta name="robots" content="index">', r).items[0].priority, 'Avertissement');
  const other = {...response,responseHeaders:[{name:'X-Robots-Tag',value:'GPTBot: noindex'}]};
  assert.equal(run('seo-robots-conflicts', '<meta name="robots" content="index">', other).items[0].priority, 'Information');
});
test('Robots parameters: -1 and 0 valid, malformed values fail', () => {
  for (const v of ['-1','0','120']) assert.equal(run('seo-robots-parameters', `<meta name="robots" content="max-snippet:${v}">`).score, 1);
  for (const v of ['-2','abc','2.5','']) assert.equal(run('seo-robots-parameters', `<meta name="robots" content="max-snippet:${v}">`).score, 0);
  assert.equal(run('seo-robots-parameters', '<meta name="robots" content="max-image-preview:huge">').score, 0);
});
test('Product: name and one branch are required, offers alone is not mandatory', () => {
  assert.equal(run('seo-product-required-fields', schema({'@type':'Product',name:'Objet'})).score, 0);
  const review = run('seo-product-required-fields', schema({'@type':'Product',name:'Objet',review:{'@type':'Review'}}));
  assert.equal(review.scoreDisplayMode, 'informative');
  assert.equal(review.items.some(i=>i.priority==='Erreur'), false);
  assert.equal(run('seo-product-required-fields', schema({'@type':'Product',offers:{'@type':'Offer',price:1}})).score, 0);
});
test('Product Offer: free price, nested price, missing price and decimal comma', () => {
  assert.equal(run('seo-product-offer-prices', product({'@type':'Offer',price:0})).score, 1);
  assert.equal(run('seo-product-offer-prices', product({'@type':'Offer',priceSpecification:{price:'12.50',priceCurrency:'EUR'}})).score, 1);
  assert.equal(run('seo-product-offer-prices', product({'@type':'Offer',price:'12,50'})).score, 0);
  assert.equal(run('seo-product-offer-prices', product({'@type':'Offer',price:-2})).score, 0);
  assert.equal(run('seo-product-offer-prices', product({'@type':'Offer',price:null})).score, 0);
  assert.equal(run('seo-product-offer-prices', product(undefined)).notApplicable, true);
});
test('AggregateOffer requires currency, unlike Offer snippets', () => {
  assert.equal(run('seo-product-offer-prices', product({'@type':'AggregateOffer',lowPrice:0})).score, 0);
  assert.equal(run('seo-product-offer-prices', product({'@type':'AggregateOffer',lowPrice:0,priceCurrency:'EUR'})).score, 1);
});
test('JSON-LD graph: local @id resolution and JSON property path', () => {
  const html = schema({'@graph':[{'@type':'Product',name:'Objet',offers:{'@id':'#offer'}},{'@type':'Offer','@id':'#offer',price:0}]});
  const r=run('seo-product-offer-prices', html);
  assert.equal(r.score,1);
  assert.match(r.items[0].element,/JSON-LD\[0\]\$\.@graph\[0\]\.offers\[0\]/);
});
test('Unsupported contexts and unresolved references never turn into a perfect score', () => {
  assert.equal(run('seo-product-required-fields', ld({'@context':'https://other.example/context','@type':'Product',name:'Objet',offers:{price:5}})).scoreDisplayMode,'informative');
  assert.equal(run('seo-product-offer-prices', product({'@id':'https://other.example/offer'})).scoreDisplayMode,'informative');
});
test('Breadcrumb: final item URL optional and nested Thing.name supported', () => {
  const html=schema({'@type':'BreadcrumbList',itemListElement:[
    {'@type':'ListItem',position:1,item:{'@id':'https://www.lemonde.fr/',name:'Accueil'}},
    {'@type':'ListItem',position:2,name:'Rubrique'}]});
  assert.equal(run('seo-breadcrumb-required-fields',html).score,1);
});
test('Breadcrumb: one item, missing intermediate URL, duplicate position fail', () => {
  const one={'@type':'ListItem',position:1,name:'Accueil'};
  assert.equal(run('seo-breadcrumb-required-fields',schema({'@type':'BreadcrumbList',itemListElement:[one]})).score,0);
  assert.equal(run('seo-breadcrumb-required-fields',schema({'@type':'BreadcrumbList',itemListElement:[one,{...one}]})).score,0);
});
test('Article missing recommendations is informational, not ineligible', () => {
  const r=run('seo-article-recommendations',schema({'@type':'NewsArticle'}));
  assert.equal(r.score,null);
  assert.equal(r.items.some(i=>i.priority==='Erreur'),false);
});
test('Image alt empty may be decorative; missing alt warrants review only', () => {
  const r=run('seo-image-alternatives','<img src="a.png" alt=""><img src="b.png">');
  assert.equal(r.score,null);
  assert.equal(r.items[0].priority,'Information');
  assert.equal(r.items[1].priority,'Avertissement');
});
test('Hreflang local self reference is checked without pretending reciprocity', () => {
  assert.equal(run('seo-hreflang-self-reference',`<link rel="alternate" hreflang="fr" href="${url}">`).items[0].priority,'Conforme');
  assert.equal(run('seo-hreflang-self-reference','<link rel="alternate" hreflang="en" href="https://example.com/en">').items[0].priority,'Avertissement');
});
test('Every detailed rule links directly to Google and documents its scope', () => {
  for(const r of detailedSeoRules) {
    assert.ok(r.source.startsWith('https://developers.google.com/search/docs/'));
    assert.ok(r.description.length>10);
    assert.equal(r.reviewedAt,'2026-09-30');
  }
});
