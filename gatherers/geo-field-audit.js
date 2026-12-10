import {Audit} from 'lighthouse';
import {documentModel} from '../packages/core/document.js';
import {documentModel as englishModel} from '../packages/core/en/document.js';
import {fieldTimeline} from '../packages/core/geo-timeline.js';
import {message} from '../packages/core/i18n.js';

const labels = {
  start: ['Navigation', 'Navigation'], html: ['HTML initial', 'Initial HTML'], json: ['JSON-LD', 'JSON-LD'],
  dom: ['Texte visible', 'Visible text'], missing: ['Non observé à la fin', 'Not observed by the end'],
  end: ['Fin de collecte', 'Observation ended'], lcp: ['Candidat LCP du diagnostic', 'Diagnostic LCP candidate'],
  noLcp: ['Aucun candidat LCP', 'No LCP candidate'], unverifiedLcp: ['LCP non vérifié', 'LCP unverified'],
  unverified: ['Collecte indisponible', 'Observation unavailable'],
  title: ['Titre', 'Title'], price: ['Prix', 'Price'], currency: ['Devise', 'Currency'],
  stock: ['Disponibilité', 'Availability'], author: ['Auteur', 'Author'], date: ['Publication', 'Published'],
  sku:['Référence produit','Product SKU'], rating:['Note agrégée','Aggregate rating'], reviewCount:['Nombre d’avis','Review count'], modified:['Mise à jour','Updated'],
  intro: ['Début du texte', 'Opening text'], product: ['Produit', 'Product'], article: ['Article', 'Article'], page: ['Page', 'Page'],
};

export default class GeoFieldAudit extends Audit {
  static get meta() {
    return {id: 'geo-field-timeline', scoreDisplayMode: 'informative',
      title: message('fields.title', 'Quand les informations de la page deviennent-elles disponibles ?', 'When does page information become available?'),
      description: message('fields.description', 'Second chargement, après la mesure Lighthouse. Le HTML et le JSON-LD sont datés à la fin de sa réponse. Le repère LCP et le texte visible sont observés pendant ce chargement.',
        'Second load, after Lighthouse measurement. HTML and JSON-LD use its response end time. The LCP marker and visible text are observed during this load.'),
      requiredArtifacts: ['TimelineDiagnostic', 'settings']};
  }
  static audit(artifacts) {
    const fr = artifacts.settings.locale.startsWith('fr');
    const label = key => labels[key]?.[fr ? 0 : 1] || '';
    const diagnostic = artifacts.TimelineDiagnostic;
    if (!diagnostic) return {score: null, displayValue: label('unverified')};
    const model = (fr ? documentModel : englishModel)(diagnostic.html, diagnostic.url);
    const {profile, rows} = fieldTimeline(model, diagnostic.fields, diagnostic.lcp);
    const visible = rows.filter(row => row.kind === 'dom').length;
    const total = visible + rows.filter(row => row.kind === 'missing').length;
    const summary = label(profile) + ' · ' + visible + '/' + total + (fr ? ' champs visibles' : ' visible fields');
    return {score: null, displayValue: summary, details: Audit.makeTableDetails([
      {key: 'time', valueType: 'numeric', label: 'ms'},
      {key: 'event', valueType: 'text', label: 'Observation'},
      {key: 'name', valueType: 'text', label: fr ? 'Champ' : 'Field'},
      {key: 'value', valueType: 'text', label: fr ? 'Extrait' : 'Excerpt'},
      {key: 'proof', valueType: 'text', label: fr ? 'Preuve' : 'Evidence'},
    ], rows.map(row => ({...row, profile, event: label(row.kind), name: label(row.field)})))};
  }
}
