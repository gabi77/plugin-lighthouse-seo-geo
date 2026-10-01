import {mkdirSync, writeFileSync} from 'node:fs';
import {seoRules, geoRules} from '../packages/core/rules.js';

const groups = [
  ['seo', seoRules, 'lighthouse-plugin-seo-advanced', 'SEO avancé', 'Contrôles techniques et diagnostics détaillés. Le score ne couvre que les règles applicables et vérifiables, pas tout le référencement.'],
  ['geo', geoRules, 'lighthouse-plugin-geo-audit', 'GEO', 'Score limité à HTTP/directives Google et extraits. Lire les diagnostics de couverture : aucun score prédictif de classement ou de citation IA.'],
];
let doc = '# Référentiel des contrôles\n\nChaque règle expose une preuve, un critère, une action et une référence officielle. Les exigences pour un résultat enrichi ne sont pas des obligations universelles de référencement. Les pondérations constituent un choix du plugin, pas une notation Google.\n\n';
doc += 'Les contextes JSON-LD externes, alias et vocabulaires personnalisés ne sont pas développés. Une vérification partielle reste explicitement signalée.\n\n';
for (const [folder, rules, name, title, description] of groups) {
  mkdirSync(`packages/${folder}/audits`, {recursive: true});
  for (const rule of rules) {
    writeFileSync(`packages/${folder}/audits/${rule.id}.js`, `import {makeAudit, ${folder}Rules} from 'lighthouse-seo-geo-core';\nexport default makeAudit(${folder}Rules.find(rule => rule.id === '${rule.id}'));\n`);
    doc += `## ${rule.id}\n\n**${rule.title}**\n\n${rule.description}\n\n- Traitement : ${rule.weight ? `noté, poids ${rule.weight} ; erreurs certaines uniquement` : 'informatif ou manuel, hors score'}.\n- Périmètre : HTML initial${rule.artifacts.includes('DevtoolsLog') ? ' et réponse HTTP observée' : ''}.\n- [Documentation officielle](${rule.source}).\n- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.\n\n`;
  }
  writeFileSync(`packages/${folder}/plugin.js`, `export default ${JSON.stringify({
    audits: rules.map(r => ({path: `${name}/audits/${r.id}.js`})),
    category: {title, description, supportedModes: ['navigation'], auditRefs: rules.map(r => ({id: r.id, weight: r.weight}))},
  }, null, 2)};\n`);
}
doc += '## Collecte avancée\n\n';
for (const [id, scope, source] of [
  ['geo-robots-access', 'Décisions robots.txt par agent, indépendamment du WAF et des droits d’entraînement.', 'https://developers.google.com/search/docs/crawling-indexing/robots/intro'],
  ['geo-rendered-content', 'Texte initial/rendu ; la différence ne prouve pas une perte d’indexation.', 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics'],
  ['seo-rendered-metadata-drift', 'Title, description, directives robots/Googlebot, canonical et nombre de blocs JSON-LD avant/après JavaScript.', 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics'],
  ['geo-google-access-summary', 'Synthèse HTTP/robots/noindex et limites de couverture. Indexation réelle non vérifiée.', 'https://developers.google.com/search/docs/appearance/ai-features'],
]) doc += `### ${id}\n\n${scope} Diagnostic hors score. [Documentation Google](${source}).\n\n`;
mkdirSync('docs', {recursive: true});
writeFileSync('docs/rules.md', doc);
console.log(`${seoRules.length + geoRules.length} règles de plugins, 4 diagnostics avancés ; catalogue mis à jour.`);
