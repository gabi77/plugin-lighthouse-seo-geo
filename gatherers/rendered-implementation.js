import {Audit} from 'lighthouse';
import {documentModel, clean, text} from 'lighthouse-seo-geo-core/document.js';
import {table} from 'lighthouse-seo-geo-core';

export default class RenderedAudit extends Audit {
  static get meta() {
    return {id: 'geo-rendered-content', title: 'Contenu initial et contenu rendu par JavaScript', scoreDisplayMode: 'informative',
      description: 'Comparaison indicative du texte principal ; HTML initial et texte visible ne sont pas strictement équivalents. ' +
        'Aucun seuil de longueur ni pénalité JavaScript. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).',
      requiredArtifacts: ['MainDocumentContent', 'URL', 'SeoGeoPage']};
  }
  static audit({MainDocumentContent, URL, SeoGeoPage: {rendered}}) {
    const model = documentModel(MainDocumentContent, URL.finalDisplayedUrl);
    const main = model.nodes.find(n => n.tagName === 'main' || n.attrs?.some(a => a.name === 'role' && a.value === 'main'));
    const initial = main ? clean(text(main)) : model.bodyText;
    const final = clean(rendered.text);
    return {score: null, details: table([
      {element: 'Texte initial', observation: `${initial.length} caractères — ${initial.slice(0, 400)}`, priority: 'Information', basis: 'Diagnostic ou recommandation', expected: 'Diagnostic indicatif, sans conclusion automatique sur l’indexation', reference: {type: 'link', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics', text: 'Google Search Central'}, correction: 'Vérifier que les informations essentielles sont accessibles aux moteurs ciblés.'},
      {element: 'Texte rendu', observation: `${final.length} caractères (capture limitée à 200 000) — ${final.slice(0, 400)}`, priority: 'Information', basis: 'Diagnostic ou recommandation', expected: 'Diagnostic indicatif, sans conclusion automatique sur l’indexation', reference: {type: 'link', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics', text: 'Google Search Central'}, correction: 'Inspecter les différences, les contenus masqués et les délais de chargement ; pas de conclusion automatique sur l’indexation.'},
    ])};
  }
}
