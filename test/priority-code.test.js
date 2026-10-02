import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seoRules, geoRules, makeAudit} from '../packages/core/index.js';
import {seoRules as enSeo, geoRules as enGeo} from '../packages/core/en/rules.js';
import {priorityCode} from '../packages/core/audit-engine.js';
import {priorityCode as enPriorityCode} from '../packages/core/en/audit-engine.js';
import {documentModel} from '../packages/core/document.js';
import {documentModel as englishModel} from '../packages/core/en/document.js';
import {locales} from 'lighthouse/shared/localization/locales.js';

const CODES = new Set(['error', 'warning', 'review', 'info', 'unverified', 'pass']);
const ctx = {response: {statusCode: 200, responseHeaders: []}};

test('every priority label produced on the fixtures has a stable code, in both languages', () => {
  const seen = new Set();
  for (const fixture of ['good', 'bad']) {
    const html = readFileSync(new URL(`./fixtures/${fixture}.html`, import.meta.url), 'utf8');
    const fr = documentModel(html, 'https://example.com/page');
    const en = englishModel(html, 'https://example.com/page');
    for (const rule of [...seoRules, ...geoRules]) {
      for (const item of rule.run(fr, ctx).items) {
        assert.ok(CODES.has(priorityCode(item.priority)), `${rule.id}: « ${item.priority} »`);
        seen.add(priorityCode(item.priority));
      }
    }
    for (const rule of [...enSeo, ...enGeo]) {
      for (const item of rule.run(en, ctx).items) {
        assert.ok(CODES.has(enPriorityCode(item.priority)), `${rule.id}: « ${item.priority} »`);
      }
    }
  }
  assert.ok(seen.has('error'), 'the bad fixture must produce at least one error row');
});

test('same code for the same row in French and in English', () => {
  assert.equal(priorityCode('Erreur'), 'error');
  assert.equal(enPriorityCode('Error'), 'error');
  assert.equal(priorityCode('Non vérifié'), 'unverified');
  assert.equal(enPriorityCode('Unverified'), 'unverified');
  assert.equal(priorityCode('Élevée'), 'error');
  assert.equal(priorityCode('Conforme'), 'pass');
  assert.equal(enPriorityCode('High'), 'error');
  assert.equal(enPriorityCode('Pass'), 'pass');
  assert.equal(priorityCode('libellé inconnu'), undefined);
});

test('plugin strings are registered in en-US, not only as formattedDefault', () => {
  const meta = makeAudit(seoRules[0]).meta;
  assert.ok(locales['en-US'][meta.title.i18nId], meta.title.i18nId);
  assert.ok(locales.fr[meta.title.i18nId], meta.title.i18nId);
});
