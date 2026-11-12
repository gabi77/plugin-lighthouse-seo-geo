import {Audit} from 'lighthouse';
import {modelForAudit} from '../packages/core/document.js';
import {modelForAudit as englishModel} from '../packages/core/en/document.js';
import {fieldTimeline} from '../packages/core/geo-timeline.js';
import {message} from '../packages/core/i18n.js';

const labels = {
  start: ['Navigation', 'Navigation'], html: ['HTML initial', 'Initial HTML'], json: ['JSON-LD', 'JSON-LD'],
  dom: ['Texte visible', 'Visible text'], missing: ['Non observé à la fin', 'Not observed by the end'],
  end: ['Fin de collecte', 'Observation ended'], lcp: ['Dernier candidat LCP', 'Last LCP candidate'],
  noLcp: ['Aucun candidat LCP', 'No LCP candidate'], unverifiedLcp: ['LCP non vérifié', 'LCP unverified'],
  unverified: ['Collecte indisponible', 'Observation unavailable'],
  title: ['Titre', 'Title'], price: ['Prix', 'Price'], currency: ['Devise', 'Currency'],
  stock: ['Disponibilité', 'Availability'], author: ['Auteur', 'Author'], date: ['Publication', 'Published'],
  intro: ['Début du texte', 'Opening text'], product: ['Produit', 'Product'], article: ['Article', 'Article'], page: ['Page', 'Page'],
};

export default class GeoFieldAudit extends Audit {
  static get meta() {
    return {id: 'geo-field-timeline', scoreDisplayMode: 'informative',
      title: message('fields.title', 'Quand les informations de la page deviennent-elles disponibles ?', 'When does page information become available?'),
      description: message('fields.description', 'Le HTML et le JSON-LD sont datés à la fin de la réponse. Le texte visible est daté à sa première observation dans le DOM. Le repère LCP correspond au candidat observé dans le navigateur.',
        'HTML and JSON-LD use the end of the document response. Visible text uses the first DOM observation. The LCP marker is the candidate observed in the browser.'),
      requiredArtifacts: ['MainDocumentContent', 'URL', 'GeoFieldObserver', 'LcpTimeline', 'settings']};
  }
  static audit(artifacts) {
    const fr = artifacts.settings.locale.startsWith('fr');
    const label = key => labels[key]?.[fr ? 0 : 1] || '';
    const {profile, rows} = fieldTimeline(fr ? modelForAudit(artifacts) : englishModel(artifacts), artifacts.GeoFieldObserver, artifacts.LcpTimeline);
    return {score: null, displayValue: label(profile), details: Audit.makeTableDetails([
      {key: 'time', valueType: 'numeric', label: 'ms'},
      {key: 'event', valueType: 'text', label: 'Observation'},
      {key: 'name', valueType: 'text', label: fr ? 'Champ' : 'Field'},
      {key: 'value', valueType: 'text', label: fr ? 'Extrait' : 'Excerpt'},
      {key: 'proof', valueType: 'text', label: fr ? 'Preuve' : 'Evidence'},
    ], rows.map(row => ({...row, profile, event: label(row.kind), name: label(row.field)})))};
  }
}
