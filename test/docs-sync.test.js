import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import seo from '../packages/seo/plugin.js';
import geo from '../packages/geo/plugin.js';
import aeo from '../packages/aeo/plugin.js';
import advanced from '../config/advanced.js';
import {helpText} from '../scripts/cli.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('README and CLI counts stay synchronized with generated plugin/config audit counts', () => {
  const basic = seo.audits.length + geo.audits.length + aeo.audits.length;
  const advancedCount = advanced.audits.length;
  const fr = read('README.md');
  const en = read('README.en.md');

  assert.equal(basic, 31);
  assert.equal(advancedCount, 40);

  assert.match(fr, new RegExp(`audits-${advancedCount}%20Advanced%20%7C%20${basic}%20Basic`));
  assert.ok(fr.includes(`**${advancedCount} contrôles en mode Advanced**`));
  assert.ok(fr.includes(`**${basic} contrôles en mode Basic**`));
  assert.ok(fr.includes(`| Nombre d'audits | **${basic}** | **${advancedCount}** |`));

  assert.match(en, new RegExp(`audits-${advancedCount}%20Advanced%20%7C%20${basic}%20Basic`));
  assert.ok(en.includes(`**${advancedCount} checks in Advanced mode**`));
  assert.ok(en.includes(`**${basic} checks in Basic mode**`));
  assert.ok(en.includes(`| Audit count | **${basic}** | **${advancedCount}** |`));

  assert.ok(helpText('fr').includes(`--mode advanced      ${advancedCount} audits`));
  assert.ok(helpText('fr').includes(`--mode basic         ${basic} audits`));
  assert.ok(helpText('en').includes(`--mode advanced      ${advancedCount} audits`));
  assert.ok(helpText('en').includes(`--mode basic         ${basic} plugin audits`));
});

test('README versions and visual references match the current package and generated screenshots', () => {
  const version = JSON.parse(read('package.json')).version;
  for (const [language, file] of [['fr','README.md'], ['en','README.en.md']]) {
    const content = read(file);
    assert.ok(content.includes(`version-${version}`));
    assert.ok(content.includes(`docs/screenshots/geo-category-${language}.png`));
    assert.ok(content.includes(`docs/screenshots/cli-${language}.svg`));
    assert.ok(existsSync(new URL(`../docs/screenshots/geo-category-${language}.png`, import.meta.url)));
    assert.ok(existsSync(new URL(`../docs/screenshots/cli-${language}.svg`, import.meta.url)));
  }
});
