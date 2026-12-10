import {Audit, NetworkRecords} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {modelForAudit, directives} from 'lighthouse-seo-geo-core/document.js';
import {robotDecisions} from 'lighthouse-seo-geo-core/robots.js';

export default class GoogleAccess extends Audit {
  static get meta() {
    return {id: 'geo-google-access-summary', title: 'Google : interaction robots.txt et noindex', scoreDisplayMode: 'informative',
      description: 'Examine le cas où robots.txt empêche Googlebot de lire une directive noindex. Les résultats HTTP et l’indexabilité globale restent natifs ; aucune preuve d’indexation ou de citation. ' +
        '[Google : fonctionnalités IA](https://developers.google.com/search/docs/appearance/ai-features).',
      requiredArtifacts: ['MainDocumentContent', 'URL', 'DevtoolsLog', 'SeoGeoPage']};
  }
  static async audit(a, context) {
    const records = await NetworkRecords.request(a.DevtoolsLog, context);
    const url = (a.URL.finalDocumentUrl || a.URL.finalDisplayedUrl).split('#')[0];
    const response = records.filter(r => r.resourceType === 'Document' && r.url.split('#')[0] === url).at(-1);
    const m = modelForAudit(a);
    const dirs = directives(m, response?.responseHeaders || []).filter(d => ['*', 'googlebot'].includes(d.agent));
    const noindex = dirs.some(d => d.tokens.some(t => ['noindex', 'none'].includes(t)));
    const google = robotDecisions(a.SeoGeoPage.robots, a.URL.finalDisplayedUrl).find(d => d.agent === 'Googlebot');
    const partial = !response || google.allowed === undefined;
    const interaction = google.allowed === false && noindex;
    const items = [];
    if (interaction) items.push({element: 'Interaction robots.txt / noindex', priority: 'À vérifier',
      observation: 'Exploration interdite et directive noindex locale détectée',
      correction: 'Google doit pouvoir explorer la page pour lire noindex. robots.txt ne garantit pas la désindexation de l’URL.'});
    if (partial) items.push({element: 'Interaction robots.txt / noindex', priority: 'Non vérifié',
      observation: 'Impossible de vérifier l’interaction sans réponse HTTP et politique robots exploitables.', correction: 'Contrôler la réponse destinée aux robots réels.'});
    if (!partial && !interaction) items.push({element: 'Interaction robots.txt / noindex', priority: 'Information',
      observation: 'Aucune interaction bloquant la lecture de noindex détectée dans le périmètre observé.', correction: 'Vérifier la politique d’indexation attendue.'});
    items.push({element: 'Indexation et citation', priority: 'Non vérifié', observation: 'Non déductibles de cet audit',
      correction: 'Utiliser Inspection de l’URL et les rapports Search Console pour le statut d’indexation.'});
    return {score: null, displayValue: partial ? 'Couverture partielle de l’interaction' : 'Diagnostic croisé uniquement',
      details: table(items.map(item => ({...item, basis: 'Diagnostic ou recommandation', expected: 'Distinguer permission d’exploration, directive d’indexation et indexation réelle',
        reference: {type: 'link', url: 'https://developers.google.com/search/docs/appearance/ai-features', text: 'Google Search Central'}})))};
  }
}
