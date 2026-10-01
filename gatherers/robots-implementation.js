import {Audit} from 'lighthouse';
import {table} from 'lighthouse-seo-geo-core';
import {robotDecisions} from 'lighthouse-seo-geo-core/robots.js';

const purposes = {
  search: 'Recherche / visibilité',
  'search-grounding': 'Recherche / grounding',
  training: 'Entraînement de modèles',
  'user-fetch': 'Accès déclenché par l’utilisateur',
  'ai-use': 'Usage IA / grounding, hors classement Search',
};
const policy = {
  standard: 'robots.txt applicable',
  'product-token': 'Jeton de contrôle dans robots.txt',
  'user-initiated-may-ignore': 'Accès utilisateur : robots.txt peut ne pas s’appliquer',
  'user-initiated-generally-ignores': 'Accès utilisateur : robots.txt généralement ignoré',
};

export default class RobotsAudit extends Audit {
  static get meta() {
    return {id: 'geo-robots-access', title: 'Matrice robots.txt — Search, IA et entraînement', scoreDisplayMode: 'informative',
      description: 'Présente séparément recherche, grounding, entraînement et accès initié par l’utilisateur. ' +
        'Un choix d’entraînement n’est pas traité comme un signal de classement. Les User-Agent peuvent être usurpés : ce diagnostic ne remplace pas la vérification IP/WAF. ' +
        '[Google](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) · ' +
        '[OpenAI](https://developers.openai.com/api/docs/bots) · ' +
        '[Anthropic](https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) · ' +
        '[Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) · ' +
        '[Bing](https://www.bing.com/webmasters/help/help/which-crawlers-does-bing-use-8c184ec0).',
      requiredArtifacts: ['SeoGeoPage']};
  }

  static audit({SeoGeoPage: {robots, rendered}}) {
    const decisions = robotDecisions(robots, rendered.url);
    const items = decisions.map(d => {
      const declared = d.allowed === undefined ? 'Non vérifié' : d.allowed ? 'Autorisé par robots.txt' : 'Interdit par robots.txt';
      const purpose = purposes[d.purpose] || d.purpose;
      const applicability = policy[d.robotsPolicy] || d.robotsPolicy;
      const visibility = d.searchImpact === 'direct' ? 'impact potentiel direct sur la visibilité du service concerné' :
        d.searchImpact === 'indirect' ? 'impact potentiel sur les réponses déclenchées par l’utilisateur' :
          'indépendant du classement Search';
      return {
        element: `${d.provider} — ${d.agent}${d.line > 0 ? ` — ligne ${d.line}` : ''}`,
        observation: `${declared} — ${purpose} — ${applicability} — ${visibility}`,
        priority: d.allowed === undefined ? 'Non vérifié' : 'Information',
        basis: 'Diagnostic ou recommandation',
        expected: d.searchImpact === 'direct' ?
          'Politique cohérente avec l’objectif de visibilité dans le service de recherche concerné' :
          'Choix éditorial explicite ; ne pas transformer une préférence d’entraînement en pénalité GEO',
        reference: {type: 'link', url: d.documentation, text: `Documentation ${d.provider}`},
        correction: robots.state === 'unknown' ? `${robots.reason}. Vérifier ${robots.url}.` :
          d.robotsPolicy.startsWith('user-initiated') ?
            'Vérifier la politique officielle du fournisseur et les journaux WAF/CDN : les accès déclenchés par un utilisateur peuvent suivre des règles différentes du crawl automatique.' :
            'Comparer cette décision à votre politique de visibilité et d’utilisation des contenus. Vérifier séparément IP, WAF/CDN et logs des robots réels.',
      };
    });
    return {score: null, displayValue: robots.state === 'unknown' ? 'Non vérifié' : `${items.length} agents documentés`, details: table(items)};
  }
}
