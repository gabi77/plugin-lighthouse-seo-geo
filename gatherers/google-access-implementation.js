import {Audit, NetworkRecords} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {documentModel, directives} from 'lighthouse-seo-geo-core/document.js';
import {robotDecisions} from 'lighthouse-seo-geo-core/robots.js';

export default class GoogleAccess extends Audit {
  static get meta() {
    return {id: 'geo-google-access-summary', title: 'Google : synthèse des prérequis et de leur couverture', scoreDisplayMode: 'informative',
      description: 'Combine HTTP, robots.txt et noindex. Aucun verdict sur l’indexation réelle, les droits d’accès WAF ou la citation IA. ' +
        '[Google : fonctionnalités IA](https://developers.google.com/search/docs/appearance/ai-features).',
      requiredArtifacts: ['MainDocumentContent', 'URL', 'DevtoolsLog', 'SeoGeoPage']};
  }
  static async audit(a, context) {
    const records = await NetworkRecords.request(a.DevtoolsLog, context);
    const url = (a.URL.finalDocumentUrl || a.URL.finalDisplayedUrl).split('#')[0];
    const response = records.filter(r => r.resourceType === 'Document' && r.url.split('#')[0] === url).at(-1);
    const m = documentModel(a.MainDocumentContent, a.URL.finalDisplayedUrl);
    const dirs = directives(m, response?.responseHeaders || []).filter(d => ['*', 'googlebot'].includes(d.agent));
    const noindex = dirs.some(d => d.tokens.some(t => ['noindex', 'none'].includes(t)));
    const google = robotDecisions(a.SeoGeoPage.robots, a.URL.finalDisplayedUrl).find(d => d.agent === 'Googlebot');
    const items = [
      {element: 'HTTP', priority: !response ? 'Non vérifié' : response.statusCode === 200 ? 'Information' : 'À vérifier', observation: response ? `HTTP ${response.statusCode}` : 'Réponse inconnue', correction: 'Contrôler la réponse destinée aux robots réels.'},
      {element: 'robots.txt / Googlebot', priority: google.allowed === undefined ? 'Non vérifié' : google.allowed ? 'Information' : 'À vérifier',
        observation: google.allowed === undefined ? a.SeoGeoPage.robots.reason : google.allowed ? 'Exploration autorisée par le fichier observé' : 'Exploration interdite par le fichier observé',
        correction: 'Un fichier robots autorisant l’accès ne prouve pas l’absence de blocage WAF/CDN.'},
      {element: 'noindex', priority: noindex ? 'À vérifier' : 'Information', observation: noindex ? 'Directive applicable à Googlebot détectée' : 'Aucun noindex local détecté',
        correction: google.allowed === false && noindex ? 'Google doit pouvoir explorer la page pour lire noindex. robots.txt ne garantit pas la désindexation de l’URL.' : 'Vérifier la politique d’indexation attendue.'},
      {element: 'Indexation et citation', priority: 'Non vérifié', observation: 'Non déductibles de cet audit', correction: 'Utiliser Inspection de l’URL et les rapports Search Console pour le statut d’indexation.'},
    ];
    return {score: null, displayValue: google.allowed === undefined ? 'Couverture partielle : robots.txt non vérifié' : 'Prérequis locaux uniquement',
      details: table(items.map(item => ({...item, basis: 'Diagnostic ou recommandation', expected: 'Distinguer permission d’exploration, directive d’indexation et indexation réelle',
        reference: {type: 'link', url: 'https://developers.google.com/search/docs/appearance/ai-features', text: 'Google Search Central'}})))};
  }
}
