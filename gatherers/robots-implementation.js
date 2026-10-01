import {Audit} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {robotDecisions} from 'lighthouse-seo-geo-core/robots.js';

export default class RobotsAudit extends Audit {
  static get meta() {
    return {id: 'geo-robots-access', title: 'Politique robots.txt par moteur', scoreDisplayMode: 'informative',
      description: 'Politique déclarée pour l’URL finale, pas une preuve d’accès depuis les IP des robots. ' +
        'GPTBot concerne l’entraînement, indépendamment de OAI-SearchBot. ' +
        '[Google : robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/intro) · ' +
        '[OpenAI](https://developers.openai.com/api/docs/bots) · [robots.txt](https://www.rfc-editor.org/rfc/rfc9309).',
      requiredArtifacts: ['SeoGeoPage']};
  }
  static audit({SeoGeoPage: {robots, rendered}}) {
    return {score: null, displayValue: robots.state === 'unknown' ? 'Non vérifié' : 'Politique déclarée',
      details: table(robotDecisions(robots, rendered.url).map(d => ({
        element: `${d.agent}${d.line > 0 ? ` — ligne ${d.line}` : ''}`,
        observation: `${d.allowed === undefined ? 'Non vérifié' : d.allowed ? 'Autorisé par robots.txt' : 'Interdit par robots.txt'} — ${d.purpose}`,
        priority: d.allowed === undefined ? 'Non vérifié' : 'Information',
        basis: 'Diagnostic ou recommandation',
        expected: 'Politique robots.txt cohérente avec l’objectif d’exploration du robot concerné',
        reference: {type: 'link', url: 'https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec', text: 'Google Search Central'},
        correction: robots.state === 'unknown' ? `${robots.reason}. Vérifier ${robots.url}.` :
          'Comparer à votre politique. Vérifier séparément WAF/CDN, authentification et logs des vrais robots.',
      })))};
  }
}
