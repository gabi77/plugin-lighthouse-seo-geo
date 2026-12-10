import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {message} from '../packages/core/i18n.js';
import {seoRules, geoRules} from '../packages/core/rules.js';
import {activeRules, categoryWeight, retiredAudits} from '../packages/core/audit-coverage.js';

const groups = [
  ['seo', activeRules(seoRules), 'lighthouse-plugin-seo-advanced', 'SEO avancé', 'Contrôles techniques et diagnostics détaillés. Le score ne couvre que les règles applicables et vérifiables, pas tout le référencement.'],
  ['geo', activeRules(geoRules), 'lighthouse-plugin-geo-audit', 'GEO', 'Score limité aux directives d’extraits Google. Indexabilité documentée dans SEO avancé. Lire les diagnostics de couverture : aucun score prédictif de classement ou de citation IA.'],
];
let doc = '# Référentiel des contrôles\n\nChaque règle expose une preuve, un critère, une action et une référence officielle. Les exigences pour un résultat enrichi ne sont pas des obligations universelles de référencement. Les pondérations constituent un choix du plugin, pas une notation Google.\n\n';
doc += 'Les contextes JSON-LD externes, alias et vocabulaires personnalisés ne sont pas développés. Une vérification partielle reste explicitement signalée.\n\n';
for (const [folder, rules, name, title, description] of groups) {
  mkdirSync(`packages/${folder}/audits`, {recursive: true});
  for (const id of Object.keys(retiredAudits).filter(id => id.startsWith(`${folder}-`))) {
    rmSync(`packages/${folder}/audits/${id}.js`, {force: true});
  }
  for (const rule of rules) {
    writeFileSync(`packages/${folder}/audits/${rule.id}.js`, `import {makeAudit, ${folder}Rules} from 'lighthouse-seo-geo-core';\nexport default makeAudit(${folder}Rules.find(rule => rule.id === '${rule.id}'));\n`);
    doc += `## ${rule.id}\n\n**${rule.title}**\n\n${rule.description}\n\n- Traitement : ${categoryWeight(rule) ? `noté, poids ${categoryWeight(rule)} ; erreurs certaines uniquement` : rule.weight ? 'diagnostic hors score de catégorie ; notation native prioritaire' : 'informatif ou manuel, hors score'}.\n- Périmètre : HTML initial${rule.artifacts.includes('DevtoolsLog') ? ' et réponse HTTP observée' : ''}.\n- [Documentation officielle](${rule.source}).\n- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.\n\n`;
  }
  writeFileSync(`packages/${folder}/plugin.js`, `import {message} from 'lighthouse-seo-geo-core/i18n.js';\nconst title = message('${folder}.category', ${JSON.stringify(title)}, ${JSON.stringify(folder === 'seo' ? 'Advanced SEO' : 'GEO')});\nconst description = message('${folder}.description', ${JSON.stringify(description)}, ${JSON.stringify(folder === 'seo' ? 'Detailed technical checks and diagnostics. The score covers only applicable and verifiable rules, not all SEO.' : 'Score limited to Google snippet directives. Indexability is reported under Advanced SEO. Read coverage diagnostics: this is not a prediction of ranking or AI citation.')});\nconst plugin = ${JSON.stringify({
    audits: rules.map(r => ({path: `${name}/audits/${r.id}.js`})),
    category: {title: message(`${folder}.category`, title, folder === 'seo' ? 'Advanced SEO' : 'GEO'),
      description: message(`${folder}.description`, description, folder === 'seo' ? 'Detailed technical checks and diagnostics. The score covers only applicable and verifiable rules, not all SEO.' : 'Score limited to Google snippet directives. Indexability is reported under Advanced SEO. Read coverage diagnostics: this is not a prediction of ranking or AI citation.'), supportedModes: ['navigation'], auditRefs: rules.map(r => ({id: r.id, weight: categoryWeight(r)}))},
  }, null, 2)};\nplugin.category.title = title;\nplugin.category.description = description;\nexport default plugin;\n`);
}
doc += '## Collecte avancée\n\n';
for (const [id, scope, source] of [
  ['seo-robots-file', 'Récupération, syntaxe des directives, groupes et déclarations Sitemap.', 'https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec'],
  ['seo-sitemap-files', 'Sitemaps déclarés et chemins usuels, index et gzip ; limites Google de 50 000 entrées et 50 Mo non compressés par sitemap ; 6 fichiers lus (2 en parallèle), 12 requêtes et 50 déclarations robots.txt au plus, profondeur 1, même origine, 60 s au total.', 'https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap'],
  ['geo-llms-file', 'Analyse complémentaire du Markdown : destinations résolues, répétitions et placement du titre. Aucune exigence Google ni garantie de citation.', 'https://llmstxt.org/'],
  ['geo-robots-access', 'Décisions robots.txt par agent, indépendamment du WAF et des droits d’entraînement.', 'https://developers.google.com/search/docs/crawling-indexing/robots/intro'],
  ['geo-field-timeline', 'Disponibilité des champs produit ou article dans le HTML, le JSON-LD et le DOM, avec repère LCP observé sur un second chargement après la mesure Lighthouse.', 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics'],
  ['geo-rendered-content', 'Texte initial/rendu ; la différence ne prouve pas une perte d’indexation.', 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics'],
  ['seo-rendered-metadata-drift', 'Title, description, directives robots/Googlebot, canonical et nombre de blocs JSON-LD avant/après JavaScript.', 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics'],
  ['geo-google-access-summary', 'Interaction entre blocage robots.txt et directive noindex, sans répéter les verdicts natifs. Indexation réelle non vérifiée.', 'https://developers.google.com/search/docs/appearance/ai-features'],
]) doc += `### ${id}\n\n${scope} Diagnostic hors score. [Référence](${source}).\n\n`;
mkdirSync('docs', {recursive: true});
doc += '### perf-lcp-scroll-snap\n\nDéfilements et candidats LCP du second chargement, hors score. [Étude de cas](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).\n';
doc += "\n## AEO — Questions et réponses\n\n[Documentation et limites AEO](aeo.md). Trois diagnostics informatifs, hors score.\n";
writeFileSync('docs/rules.md', doc);
console.log(`${activeRules(seoRules).length + activeRules(geoRules).length} règles de plugins, 9 diagnostics avancés ; catalogue mis à jour.`);

const {seoRules: englishSeo, geoRules: englishGeo} = await import('../packages/core/en/rules.js');
let englishDoc = '# Audit catalog\n\n[Français](rules.md) · English\n\nEach rule exposes evidence, a criterion, a suggested action and an official reference. Weights are plugin choices, not Google scores. Rich-result requirements are not universal SEO obligations. External JSON-LD contexts and aliases are not expanded. Partial checks remain explicit.\n\n';
for (const rule of activeRules([...englishSeo, ...englishGeo])) {
  englishDoc += `## ${rule.id}\n\n**${rule.title}**\n\n${rule.description}\n\n- Treatment: ${categoryWeight(rule) ? `scored, weight ${categoryWeight(rule)}; confirmed errors only` : rule.weight ? 'diagnostic excluded from category score; native scoring takes precedence' : 'informational or manual; excluded from score'}.\n- Scope: initial HTML${rule.artifacts.includes('DevtoolsLog') ? ' and observed HTTP response' : ''}.\n- [Official documentation](${rule.source}).\n\n`;
}
englishDoc += '## Advanced collection\n\n';
for (const file of ['robots', 'rendered', 'metadata-drift', 'google-access']) {
  const {default: audit} = await import(`../gatherers/en/${file}-implementation.js`);
  englishDoc += `### ${audit.meta.id}\n\n**${audit.meta.title}**\n\n${audit.meta.description} Informational; excluded from score.\n\n`;
}
const siteAudits = await import('../gatherers/en/site-files-implementation.js');
for (const audit of Object.values(siteAudits)) englishDoc += `### ${audit.meta.id}\n\n**${audit.meta.title}**\n\n${audit.meta.description} Informational; excluded from score.\n\n`;
englishDoc += '### geo-field-timeline\n\nInitial HTML, JSON-LD and first observed visible text by field, with the browser LCP candidate from a second load after Lighthouse measurement. Informational.\n\n';
englishDoc += '### perf-lcp-scroll-snap\n\nScroll and LCP candidate timeline from the second load, unscored. [Case study](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).\n';
englishDoc += "\n## AEO — Questions and answers\n\n[AEO methodology and limitations](aeo.en.md). Three informational diagnostics, unscored.\n";
writeFileSync('docs/rules.en.md', englishDoc);
