import {Audit} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {documentModel, clean, text} from 'lighthouse-seo-geo-core/document.js';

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
      ['title', m.all('title').map(n => clean(text(n))), [clean(rendered.title)]],
      ...['description', 'robots', 'googlebot'].map(name => [name,
        m.metas.filter(x => x.name === name).map(x => x.content).sort(),
        rendered.metas.filter(x => x.name === name).map(x => x.content).sort()]),
      ['canonical', m.links.filter(l => l.rel.includes('canonical')).map(l => m.resolve(l.href)).sort(), [...rendered.canonicals].sort()],
      ['Nombre de blocs JSON-LD', m.json.length, rendered.jsonldCount],
    ];
    return {score: null, details: table(checks.map(([element, initial, final]) => ({element,
      priority: JSON.stringify(initial) === JSON.stringify(final) ? 'Information' : 'À vérifier',
      basis: 'Diagnostic ou recommandation',
      observation: `HTML initial : ${JSON.stringify(initial)} | DOM rendu : ${JSON.stringify(final)}`,
      expected: 'Directives cohérentes avec la stratégie de la page avant et après JavaScript',
      correction: 'Si le HTML initial contient noindex, ne pas compter sur JavaScript pour le retirer : Google peut ne pas rendre la page.',
      reference: {type: 'link', url: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics', text: 'Google Search Central'},
    })))};
  }
}
