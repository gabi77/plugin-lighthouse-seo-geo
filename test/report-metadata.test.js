import {retiredAuditMigration} from '../scripts/retired-audit-migration.js';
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
      seoGeo: {pluginVersion: manifest.version, schemaVersion: '3.2.0', mode, retiredAudits: retiredAuditMigration(lhr)}
    });
  }
  assert.equal(pluginVersion, manifest.version);
  assert.equal(schemaVersion, '3.2.0');
});

test('report metadata rejects invalid mode and invalid LHR', () => {
  assert.throws(() => attachReportMetadata({}, 'unknown'), TypeError);
  for (const lhr of [null, [], 42]) assert.throws(() => attachReportMetadata(lhr, 'basic'), TypeError);
});

test('unweighted AEO is unscored and native categories are unchanged', () => {
  const aeo = {score:0,auditRefs:[{id:'aeo-question-sections',weight:0}]};
  const performance = {score:0.91,auditRefs:[{id:'largest-contentful-paint',weight:1}]};
  const lhr = {audits:{},categories:{'lighthouse-plugin-aeo-audit':aeo,performance}};
  attachReportMetadata(lhr,'advanced');
  assert.equal(aeo.score,null);
  assert.equal(performance.score,0.91);
  assert.equal(aeo.auditRefs.length,1);
  aeo.auditRefs[0].weight=1;
  aeo.score=0.5;
  attachReportMetadata(lhr,'advanced');
  assert.equal(aeo.score,0.5);
});

test('published schema is synchronized with the current report version and registry', async () => {
  const {coverageRegistry} = await import('../packages/core/coverage-registry.js');
  const schema = JSON.parse(readFileSync(new URL('../docs/schemas/lhr-seo-geo-'+schemaVersion+'.schema.json',import.meta.url),'utf8'));
  assert.equal(schema.properties.seoGeo.properties.schemaVersion.const,schemaVersion);
  assert.deepEqual(Object.keys(schema.properties.audits.properties).sort(),Object.keys(coverageRegistry).sort());
});

test('external package imports expose the same enrichment as the CLI', async () => {
  const core=await import('lighthouse-seo-geo-core');
  const publicModule=await import('lighthouse-seo-geo-core/report-metadata.js');
  assert.equal(core.attachReportMetadata,attachReportMetadata);
  assert.equal(publicModule.attachReportMetadata,attachReportMetadata);
  const manifest=JSON.parse(readFileSync(new URL('../packages/core/package.json',import.meta.url),'utf8'));
  assert.equal(core.pluginVersion,manifest.version);
  const result={audits:{'seo-title-details':{id:'seo-title-details',score:1,scoreDisplayMode:'binary',details:{items:[{priorityCode:'pass'}]}}}};
  core.attachReportMetadata(result,'basic');
  const snapshot=structuredClone(result);
  core.attachReportMetadata(result,'basic');
  assert.deepEqual(result,snapshot);
  assert.equal(result.audits['seo-title-details'].actionLevel,'pass');
});
