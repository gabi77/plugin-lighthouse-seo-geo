import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {attachReportMetadata, pluginVersion, schemaVersion} from '../scripts/report-metadata.js';

test('report metadata uses the installed package version and preserves native LHR fields', () => {
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const mode of ['basic', 'advanced']) {
    const lhr = {lighthouseVersion: '13.8.0', audits: {native: {score: 1}}};
    assert.equal(attachReportMetadata(lhr, mode), lhr);
    assert.deepEqual(JSON.parse(JSON.stringify(lhr)), {
      lighthouseVersion: '13.8.0', audits: {native: {score: 1}},
      seoGeo: {pluginVersion: manifest.version, schemaVersion: '3.0.0', mode}
    });
  }
  assert.equal(pluginVersion, manifest.version);
  assert.equal(schemaVersion, '3.0.0');
});

test('report metadata rejects invalid mode and invalid LHR', () => {
  assert.throws(() => attachReportMetadata({}, 'unknown'), TypeError);
  for (const lhr of [null, [], 42]) assert.throws(() => attachReportMetadata(lhr, 'basic'), TypeError);
});
