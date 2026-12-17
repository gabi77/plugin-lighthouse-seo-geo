import test from 'node:test';
import assert from 'node:assert/strict';
import {assembleReport} from '../scripts/report-assembly.js';
import {embedWebMcpObservation,webMcpFragment} from '../scripts/webmcp-report.js';
import {embedAdvancedEvidence,advancedEvidenceFragment} from '../scripts/advanced-evidence-report.js';
import {embedFeedReport,feedFragment} from '../scripts/feed-report.js';
import {embedTimeline,timelineFragment} from '../scripts/geo-timeline-svg.js';
test('single assembly preserves sequential renderer output in both languages',()=>{
 const html='<html><body>native content</body></html>';
 const audit={details:{items:[]}};
 const svg='<svg></svg>';
 const web={status:'compared',changes:[{name:'<script>unsafe</script>',kind:'initial-only'}]};
 const advanced={};
 const feed={status:'discovered',feeds:[{format:'rss',title:'<script>unsafe</script>',url:'https://example.com/feed',sameOrigin:true}]};
 for(const language of ['fr','en']){
  const sequential=embedFeedReport(embedAdvancedEvidence(embedWebMcpObservation(embedTimeline(html,svg,audit,language),web,language),advanced,language),feed,null,language);
  const fragments=[{html:timelineFragment(svg,audit,language)},{id:'webmcp-observation-panel',html:webMcpFragment(web,language)},{id:'advanced-evidence-panel',html:advancedEvidenceFragment(advanced,language)},{id:'feed-observation-panel',html:feedFragment(feed,null,language)}];
  assert.equal(assembleReport(html,fragments),sequential);
  assert.ok(!sequential.includes('<script>unsafe</script>'));
  assert.equal(assembleReport(sequential,fragments.slice(1)),sequential);
  assert.equal(assembleReport('missing body',fragments),'missing body');
 }
});
