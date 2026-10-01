import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {auditUrl} from './audit.js';

const good = await readFile(new URL('../test/fixtures/good.html', import.meta.url));
const bad = await readFile(new URL('../test/fixtures/bad.html', import.meta.url));
const server = createServer((req, res) => {
  if (req.url === '/robots.txt') {
    res.writeHead(200, {'content-type': 'text/plain'});
    res.end('User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /');
  } else {
    res.writeHead(200, {'content-type': 'text/html', ...(req.url === '/bad' ? {'X-Robots-Tag': 'noindex'} : {})});
    res.end(req.url === '/bad' ? bad : good);
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}`;
try {
  for (const [page, basicMode] of [['good', false], ['bad', false], ['good', true]]) {
    const {lhr} = await auditUrl(`${url}/${page}`, {basicMode, output: `reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}`,
      chromeFlags: process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []});
    assert.ok(lhr.categories['lighthouse-plugin-seo-advanced']);
    assert.ok(lhr.categories['lighthouse-plugin-geo-audit']);
    assert.equal(lhr.categories['lighthouse-plugin-geo-audit'].score, page === 'good' ? 1 : 0.25);
    const custom = Object.values(lhr.audits).filter(a => /^(seo-|geo-)/.test(a.id));
    assert.equal(custom.length, basicMode ? 28 : 32);
    const normalized = JSON.parse(await readFile(`reports/integration-${page}-${basicMode ? 'basic' : 'advanced'}/audit.findings.json`, 'utf8'));
    assert.equal(normalized.audits.length, custom.length);
    assert.equal(normalized.coverage['erreur-execution'] || 0, 0);
    for (const audit of custom) assert.notEqual(audit.scoreDisplayMode, 'error', `${audit.id}: ${audit.errorMessage}`);
    assert.equal(lhr.audits['seo-title-details'].score, page === 'good' ? 1 : 0);
    assert.equal(lhr.audits['seo-indexability-details'].score, page === 'good' ? 1 : 0);
    assert.equal(lhr.audits['seo-jsonld-syntax'].score, page === 'good' ? 1 : 0);
    const evidence = lhr.audits['seo-title-details'].details.items[0];
    assert.ok(evidence.reference.url.startsWith('https://developers.google.com/'));
    assert.ok(evidence.expected);
    assert.ok(evidence.basis);
    if (!basicMode) {
      const rows = lhr.audits['geo-robots-access'].details.items;
      assert.match(rows.find(r => r.element.startsWith('OAI-SearchBot')).observation, /Autorisé/);
      assert.match(rows.find(r => r.element.startsWith('GPTBot')).observation, /Interdit/);
      if (page === 'bad') assert.match(lhr.audits['geo-rendered-content'].details.items[1].observation, /contenu essentiel/);
      assert.equal(lhr.audits['seo-rendered-metadata-drift'].details.items.length, 6);
      assert.ok(lhr.audits['geo-google-access-summary'].details.items.some(i => i.priority === 'Non vérifié'));
    }
    console.log(`OK : ${page}, ${basicMode ? 'plugins seuls' : 'collecte avancée'}, ${custom.length} audits`);
  }
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
