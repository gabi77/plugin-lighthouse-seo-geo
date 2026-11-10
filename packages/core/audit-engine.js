import {Audit, NetworkRecords} from 'lighthouse';
import {documentModel} from './document.js';
import {seoRules, geoRules} from './rules.js';

export {seoRules, geoRules};
// Code stable de la priorité : le libellé est traduit, le code ne l'est jamais.
// Les clés sont des littéraux : le build anglais les traduit avec les libellés.
// « Élevée » (rules.js) marque un vrai problème, comme « Erreur » ; « Conforme »
// (detailed-rules.js) une ligne positive.
const PRIORITY_CODES = {'Erreur': 'error', 'Élevée': 'error', 'Avertissement': 'warning', 'À vérifier': 'review', 'Information': 'info', 'Non vérifié': 'unverified', 'Conforme': 'pass'};
export const priorityCode = label => PRIORITY_CODES[label];
// Calculé ici, pas chez chaque appelant : toute ligne passée à table() porte
// priorityCode, qu'elle vienne du moteur de règles ou d'un diagnostic avancé
// (gatherers/*-implementation.js) qui construit ses items directement.
export const table = items => Audit.makeTableDetails([
  {key: 'priorityLabel', valueType: 'text', label: 'Priorité'},
  {key: 'basis', valueType: 'text', label: 'Nature du contrôle'},
  {key: 'element', valueType: 'text', label: 'Élément / preuve'},
  {key: 'observation', valueType: 'text', label: 'Observation'},
  {key: 'expected', valueType: 'text', label: 'Attendu / critère'},
  {key: 'correction', valueType: 'text', label: 'Action conseillée'},
  {key: 'reference', valueType: 'link', label: 'Documentation'},
], items.slice(0, 200).map(item => {
  const code = priorityCode(item.priority) ?? 'info';
  const icons = {error: '✖', warning: '⚠', review: '◇', info: 'ⓘ', unverified: '?', pass: '✓'};
  return {...item, priorityCode: code, priorityLabel: `${icons[code]} ${item.priority}`};
}));

const models = new WeakMap();
export function makeAudit(rule) {
  return class extends Audit {
    static get meta() {
      return {id: rule.id, title: rule.title, ...(rule.failureTitle ? {failureTitle: rule.failureTitle} : {}),
        description: `${rule.description} [Référence officielle](${rule.source}).`,
        requiredArtifacts: rule.artifacts, scoreDisplayMode: rule.weight ? 'binary' :
          rule.id === 'geo-content-review' ? 'manual' : 'informative'};
    }
    static async audit(artifacts, context) {
      let model = models.get(artifacts);
      if (!model) {
        model = documentModel(artifacts.MainDocumentContent, artifacts.URL.finalDisplayedUrl);
        models.set(artifacts, model);
      }
      let response;
      if (rule.artifacts.includes('DevtoolsLog')) {
        const records = await NetworkRecords.request(artifacts.DevtoolsLog, context);
        const url = new URL(artifacts.URL.finalDocumentUrl || artifacts.URL.finalDisplayedUrl);
        url.hash = '';
        response = records.filter(r => r.resourceType === 'Document' && r.url.split('#')[0] === url.href).at(-1);
      }
      const {items, ...out} = rule.run(model, {response});
      const enriched = items.map(item => ({...item,
        expected: item.expected || rule.description,
        basis: item.basis || rule.basis || (rule.weight ? 'Contrôle technique local' : 'Diagnostic ou recommandation'),
        reference: {type: 'link', url: rule.source, text: rule.source.includes('developers.google.com') ? 'Google Search Central' : 'Documentation officielle'},
      }));
      return {...out, details: table(enriched),
        ...(items.length > 200 ? {warnings: ['Tableau limité aux 200 premiers éléments ; la conclusion utilise tous les éléments.']} : {})};
    }
  };
}
