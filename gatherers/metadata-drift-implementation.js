import {Audit} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {documentModel, clean, text, types} from 'lighthouse-seo-geo-core/document.js';

export default class MetadataDrift extends Audit {
  static get meta() {
    return {id: 'seo-rendered-metadata-drift', title: 'Métadonnées : différences entre HTML initial et DOM rendu', scoreDisplayMode: 'informative',
      description: 'Compare title, description, robots, googlebot, canonical et nombre de blocs JSON-LD. Une différence n’est pas automatiquement une erreur. ' +
        '[Google : JavaScript et SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).',
      requiredArtifacts: ['MainDocumentContent', 'URL', 'SeoGeoPage']};
  }
  static audit({MainDocumentContent, URL, SeoGeoPage: {rendered}}) {
    const m = documentModel(MainDocumentContent, URL.finalDisplayedUrl);
    const checks = [
      ['title', m.titles.map(n => clean(text(n))), [clean(rendered.title)]],
      ...['description', 'robots', 'googlebot'].map(name => [name,
        m.metas.filter(x => x.name === name).map(x => x.content).sort(),
        rendered.metas.filter(x => x.name === name).map(x => x.content).sort()]),
      ['canonical', m.links.filter(l => l.rel.includes('canonical')).map(l => m.resolve(l.href)).sort(), [...rendered.canonicals].sort()],
      ['Nombre de blocs JSON-LD', m.json.length, rendered.jsonldCount],
    ];
    const rows = checks.map(([element, initial, final]) => ({element,
      priority: JSON.stringify(initial) === JSON.stringify(final) ? 'Information' : 'À vérifier',
      basis: 'Diagnostic ou recommandation',
      observation: `HTML initial : ${JSON.stringify(initial)} | DOM rendu : ${JSON.stringify(final)}`,
      expected: 'Directives cohérentes avec la stratégie de la page avant et après JavaScript',
      correction: 'Si le HTML initial contient noindex, ne pas compter sur JavaScript pour le retirer : Google peut ne pas rendre la page.',
      reference: {type: 'link', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics', text: 'Google Search Central'},
    }));
    const offers = m.entityRecords.filter(record => record.schemaContext && types(record.value).includes('Offer'));
    for (const {value, path} of offers) {
      const id = value['@id'] && m.resolve(value['@id']);
      const matches = (rendered.visibleOffers || []).filter(offer => id && offer.id === id);
      const visible = matches[0];
      const numeric = /^\d+(?:[.,]\d+)?$/;
      const comparable = matches.length === 1 && offers.filter(r => r.value['@id'] && m.resolve(r.value['@id']) === id).length === 1
        && numeric.test(String(value.price ?? '')) && numeric.test(visible.price || '')
        && /^[A-Z]{3}$/.test(value.priceCurrency || '') && /^[A-Z]{3}$/.test(visible.currency || '');
      const equal = comparable && Number(visible.price.replace(',', '.')) === Number(String(value.price).replace(',', '.'))
        && visible.currency === value.priceCurrency;
      rows.push({element: `${path}.price / priceCurrency`, priority: comparable ? (equal ? 'Conforme' : 'À vérifier') : 'Non vérifié',
        observation: JSON.stringify({id, jsonld: [value.price, value.priceCurrency], visible: visible && [visible.price, visible.currency]}),
        expected: 'Même offre, même prix et même devise.',
        correction: 'Vérifier le prix affiché pour cette offre et cette variante.',
        reference: {type: 'link', url: 'https://developers.google.com/search/docs/appearance/structured-data/product-snippet', text: 'Google Search Central'}});
    }
    return {score: null, details: table(rows)};
  }
}
