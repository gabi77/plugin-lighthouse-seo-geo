import test from 'node:test';
import assert from 'node:assert/strict';
import {AI_AGENTS} from '../packages/core/ai-agents.js';
import {robotDecisions} from '../packages/core/robots.js';

test('AI crawler catalog keeps search, training and user-fetch purposes distinct', () => {
  const tokens = AI_AGENTS.map(agent => agent.token);
  assert.equal(new Set(tokens.map(token => token.toLowerCase())).size, tokens.length);
  for (const agent of AI_AGENTS) {
    assert.match(agent.documentation, /^https:\/\//);
    assert.ok(['search','search-grounding','training','user-fetch','ai-use'].includes(agent.purpose), agent.token);
    assert.ok(['direct','indirect','none'].includes(agent.searchImpact), agent.token);
  }
  assert.equal(AI_AGENTS.find(a => a.token === 'OAI-SearchBot').purpose, 'search');
  assert.equal(AI_AGENTS.find(a => a.token === 'GPTBot').purpose, 'training');
  assert.equal(AI_AGENTS.find(a => a.token === 'Google-Extended').searchImpact, 'none');
  assert.equal(AI_AGENTS.find(a => a.token === 'ChatGPT-User').purpose, 'user-fetch');
});

test('robots decisions do not conflate training opt-out with search access', () => {
  const artifact={state:'ok',body:[
    'User-agent: *','Allow: /',
    'User-agent: GPTBot','Disallow: /',
    'User-agent: OAI-SearchBot','Allow: /',
  ].join('\n')};
  const decisions=robotDecisions(artifact,'https://example.com/page');
  assert.equal(decisions.find(d=>d.agent==='GPTBot').allowed,false);
  assert.equal(decisions.find(d=>d.agent==='GPTBot').searchImpact,'none');
  assert.equal(decisions.find(d=>d.agent==='OAI-SearchBot').allowed,true);
  assert.equal(decisions.find(d=>d.agent==='OAI-SearchBot').searchImpact,'direct');
});
