import test from 'node:test';
import assert from 'node:assert/strict';
import {LlmsFile as French} from '../gatherers/site-files-implementation.js';
import {LlmsFile as English} from '../gatherers/en/site-files-implementation.js';

for (const [language, Audit] of [['fr', French], ['en', English]]) {
  const run = content => Audit.audit({URL: {finalDisplayedUrl: 'https://example.com/'},
    LlmsTxt: {status: 200, content}}).details.items;
  test(`llms ${language}: native owns absent H1, plugin owns placement and destination evidence`, () => {
    const noHeading = run('Intro\n\n- [A](/page)');
    assert.ok(noHeading.every(row => !row.observation.includes('MISSING_LEADING_H1')));
    const placement = run('Intro\n\n# Site\n\n- [A](/page)\n- [B](https://example.com/page)\n- [C](mailto:info@example.com)');
    assert.ok(placement.some(row=>row.observation.includes('MISSING_LEADING_H1')));
    assert.ok(placement.some(row=>row.observation.includes('DUPLICATE_LLMS_LINK')));
    assert.ok(placement.some(row=>row.observation.includes('LINK_NOT_HTTP_URL')));
    assert.ok(placement.some(row=>row.observation.includes('https://example.com/page')));
  });
}
