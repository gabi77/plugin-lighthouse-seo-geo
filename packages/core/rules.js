import {attr, clean, text, location, types, directives} from './document.js';
import {detailedSeoRules} from './detailed-rules.js';

export const sources = {
  essentials: 'https://developers.google.com/search/docs/essentials/technical',
  title: 'https://developers.google.com/search/docs/appearance/title-link',
  snippet: 'https://developers.google.com/search/docs/appearance/snippet',
  canonical: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls',
  robots: 'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
  links: 'https://developers.google.com/search/docs/crawling-indexing/links-crawlable',
  hreflang: 'https://developers.google.com/search/docs/specialty/international/localized-versions',
  schema: 'https://developers.google.com/search/docs/appearance/structured-data/sd-policies',
  product: 'https://developers.google.com/search/docs/appearance/structured-data/product-snippet',
  content: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ai: 'https://developers.google.com/search/docs/appearance/ai-features',
  lang: 'https://www.w3.org/International/questions/qa-html-language-declarations',
};
const row = (element, observation, correction = 'Aucune correction automatique proposée.', priority = 'Information') =>
  ({element, observation: clean(observation).slice(0, 1200), correction, priority});
const result = (items, score = null, extra = {}) => ({items, score, ...extra});
const missing = message => result([row('Collecte', message, 'Relancer avec la configuration avancée.', 'Non vérifié')], null,
  {scoreDisplayMode: 'informative', displayValue: 'Non vérifié'});
const httpUrl = value => { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } };
const hasType = (entity, names) => types(entity).some(t => names.includes(t));
const definition = (id, title, failureTitle, description, source, run, weight = 0, artifacts = ['MainDocumentContent', 'URL']) =>
  ({id, title, failureTitle, description, source, run, weight, artifacts});

export const seoRules = [
  definition('seo-title-details', 'Le titre HTML est unique et renseigné', 'Le titre HTML est absent, vide ou multiple',
    'Contrôle du HTML initial. La longueur est informative : aucune limite arbitraire de caractères.', sources.title, m => {
      const titles = m.all('title');
      return result(titles.length ? titles.map(n => row(location(n), `${clean(text(n))} (${clean(text(n)).length} caractères)`,
        'Conserver un titre unique, descriptif et propre à la page.')) : [row('title', 'Absent', 'Ajouter <title>Un titre descriptif</title>.', 'Élevée')],
      titles.length === 1 && !!clean(text(titles[0])) ? 1 : 0);
    }, 2),
  definition('seo-description-details', 'La description est unique et renseignée', 'La description est absente, vide ou multiple',
    'La description peut servir à produire un extrait ; elle ne garantit pas celui affiché par le moteur.', sources.snippet, m => {
      const metas = m.metas.filter(x => x.name === 'description');
      return result(metas.length ? metas.map(x => row(location(x.node), `${x.content} (${x.content.length} caractères)`,
        'Rédiger une description unique et fidèle au contenu.')) : [row('meta description', 'Absente', 'Ajouter une description pertinente.', 'Conseil')],
      metas.length === 1 && !!clean(metas[0].content) ? 1 : 0);
    }, 1),
  definition('seo-canonical-details', 'La canonical HTML déclarée est exploitable', 'La canonical HTML est vide, invalide ou multiple',
    'Vérifie la déclaration HTML locale. La cible et les canonical HTTP ne sont pas vérifiées ; une canonical externe peut être légitime.', sources.canonical, m => {
      const links = m.links.filter(l => l.rel.includes('canonical'));
      if (!links.length) return result([row('canonical HTML', 'Non déclarée', 'Définir une stratégie si des URL dupliquées existent.')], null,
        {scoreDisplayMode: 'informative', displayValue: 'Non déclarée — décision contextuelle'});
      const valid = links.length === 1 && !!clean(links[0].href) && httpUrl(m.resolve(links[0].href)) && !new URL(m.resolve(links[0].href)).hash;
      return result(links.map(l => row(location(l.node), `${l.href || '(vide)'} → ${m.resolve(l.href) || 'URL invalide'}`,
        'Conserver une canonical HTTP(S) unique sans fragment ; vérifier sa cible.')), valid ? 1 : 0);
    }, 2),
  definition('seo-indexability-details', 'Aucun blocage local Googlebot détecté', 'La réponse présente un obstacle à l’indexation Googlebot',
    'Profil : page publique destinée à Google. Examine statut HTTP et directives génériques/Googlebot. Ne prouve ni exploration ni indexation.', sources.robots, (m, context) => {
      if (!context.response) return missing('Réponse HTTP principale introuvable.');
      const dirs = directives(m, context.response.responseHeaders || []);
      const blocking = dirs.filter(d => ['*', 'googlebot'].includes(d.agent) && d.tokens.some(t => ['noindex', 'none'].includes(t)));
      const status = context.response.statusCode;
      return result([row('Réponse principale', `HTTP ${status}`, 'Pour une page indexable, servir son contenu avec un statut 200.', status === 200 ? 'Information' : 'Élevée'),
        ...dirs.map(d => row(`${d.origin} [${d.agent}]`, d.value,
          'Retirer noindex uniquement si cette page doit être indexée. Les directives restrictives priment.', blocking.includes(d) ? 'Élevée' : 'Information'))],
      status === 200 && !blocking.length ? 1 : 0);
    }, 3, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('seo-heading-structure', 'Structure des titres du HTML initial', undefined,
    'Diagnostic éditorial : plusieurs H1 ou un saut de niveau ne constituent pas automatiquement une erreur SEO.', sources.title, m => {
      const headings = m.nodes.filter(n => /^h[1-6]$/.test(n.tagName));
      return result(headings.length ? headings.map(n => row(location(n), clean(text(n)) || '(vide)',
        'Vérifier que les titres décrivent et organisent le contenu.')) : [row('H1–H6', 'Aucun titre dans le HTML initial', 'Vérifier aussi le contenu rendu.')]);
    }),
  definition('seo-link-details', 'Diagnostic des liens HTML', undefined,
    'Inspecte les ancres du HTML initial. Ne visite pas les cibles et ne prétend pas détecter tous les liens cassés.', sources.links, m => {
      const issues = m.all('a').flatMap(n => {
        const href = attr(n, 'href');
        const label = clean(attr(n, 'aria-label') || text(n) || '');
        const imageAlt = (n.childNodes || []).some(c => c.tagName === 'img' && clean(attr(c, 'alt')));
        if (href === undefined || /^\s*javascript:/i.test(href)) return [row(location(n), `href : ${href ?? '(absent)'}`,
          'Pour naviguer vers une page, utiliser <a href="/destination">Libellé</a>.', 'À vérifier')];
        if (!label && !imageAlt && !attr(n, 'aria-labelledby')) return [row(location(n), href,
          'Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire.', 'À vérifier')];
        return [];
      });
      return result(issues.length ? issues : [row('Liens', `${m.all('a').length} ancres ; aucune anomalie simple détectée.`)]);
    }),
  definition('seo-language-details', 'Le document déclare une langue valide', 'La langue HTML est absente ou invalide',
    'Bonne pratique HTML/accessibilité. Google ne détermine pas la langue du contenu uniquement à partir de cet attribut.', sources.lang, m => {
      const lang = attr(m.all('html')[0], 'lang') || '';
      let valid = false;
      try { valid = !!lang && Intl.getCanonicalLocales(lang).length === 1; } catch { /* invalid BCP 47 */ }
      return result([row('html[lang]', lang || '(absent)', 'Déclarer la langue réelle, par exemple <html lang="fr">.')], valid ? 1 : 0);
    }, 1),
  definition('seo-hreflang-details', 'Les déclarations hreflang locales sont exploitables', 'Des déclarations hreflang locales sont invalides',
    'Vérifie langues et URL absolues HTTP(S). La réciprocité et le statut des cibles nécessitent un crawl séparé.', sources.hreflang, m => {
      const links = m.links.filter(l => l.rel.includes('alternate') && l.hreflang !== undefined);
      if (!links.length) return result([], null, {notApplicable: true});
      const seen = new Map();
      let valid = true;
      const items = links.map(l => {
        let language = l.hreflang === 'x-default';
        try { language ||= !!l.hreflang && Intl.getCanonicalLocales(l.hreflang).length === 1; } catch { /* invalid */ }
        const key = l.hreflang.toLowerCase();
        const conflict = seen.has(key) && seen.get(key) !== l.href;
        seen.set(key, l.href);
        const ok = language && httpUrl(l.href) && !conflict;
        valid &&= ok;
        return row(location(l.node), `${l.hreflang || '(langue vide)'} → ${l.href || '(URL vide)'}`,
          'Utiliser une langue BCP 47 (ou x-default), une URL absolue et vérifier les liens de retour.', ok ? 'Information' : 'Élevée');
      });
      return result(items, valid ? 1 : 0);
    }, 1),
  definition('seo-jsonld-syntax', 'Les blocs JSON-LD ont une syntaxe JSON valide', 'Un bloc JSON-LD contient du JSON invalide',
    'Validation syntaxique uniquement : ne certifie ni Schema.org ni l’éligibilité aux résultats enrichis. Microdata et RDFa non analysés.', sources.schema, m => {
      if (!m.json.length) return result([], null, {notApplicable: true});
      return result(m.json.map(j => row(location(j.node), j.error || 'JSON valide',
        j.error ? 'Corriger le JSON puis tester avec Rich Results Test.' : 'Vérifier aussi la conformité au type et au contenu visible.', j.error ? 'Élevée' : 'Information')),
      m.json.every(j => !j.error) ? 1 : 0);
    }, 2),
  definition('seo-structured-data-profile', 'Données structurées : types et pistes de vérification', undefined,
    'Inventaire JSON-LD et conseils par type détecté, sans validation exhaustive des propriétés ni de leur véracité.', sources.schema, m => {
      const items = m.entities.map(e => {
        const fields = hasType(e, ['Product']) ? ['name', 'offers'] : hasType(e, ['Article', 'NewsArticle', 'BlogPosting']) ?
          ['headline', 'author', 'datePublished'] : hasType(e, ['Organization', 'LocalBusiness']) ? ['name', 'url'] : [];
        const absent = fields.filter(f => !e[f]);
        return row(types(e).join(', '), clean(e.name || e.headline || e['@id'] || '(sans nom)'),
          absent.length ? `Vérifier selon le profil : ${absent.join(', ')} non renseigné(s). Ce ne sont pas tous des champs obligatoires.` :
            'Comparer au contenu visible et aux exigences officielles du type.');
      });
      return result(items.length ? items : [row('JSON-LD', 'Aucun objet typé détecté', 'Ajouter un balisage seulement si un type pertinent existe.')]);
    }),
  ...detailedSeoRules,
];

export const geoRules = [
  {...seoRules.find(r => r.id === 'seo-indexability-details'), id: 'geo-indexability',
    title: 'Aucun obstacle local à l’indexation Google détecté',
    description: 'Prérequis technique pour une page publique : HTTP 200 et absence de noindex applicable à Googlebot. Ne garantit aucune citation par une IA.',
    source: sources.ai},
  definition('geo-snippet-eligibility', 'Les extraits Google ne sont pas entièrement désactivés', 'Les extraits Google sont entièrement désactivés',
    'Profil : page publique destinée aux fonctionnalités IA de Google. Une restriction volontaire reste légitime ; le score mesure uniquement ce prérequis technique.', sources.ai, (m, context) => {
      if (!context.response) return missing('En-têtes de la réponse principale indisponibles.');
      const blocked = directives(m, context.response.responseHeaders || []).filter(d => ['*', 'googlebot'].includes(d.agent) &&
        (d.tokens.includes('nosnippet') || /\bmax-snippet\s*:\s*0(?:\D|$)/i.test(d.value)));
      return result(blocked.length ? blocked.map(d => row(`${d.origin} [${d.agent}]`, d.value,
        'Autoriser les extraits seulement si cela correspond à votre politique.', 'À vérifier')) :
        [row('Directives Google', 'Aucun nosnippet ou max-snippet:0 applicable détecté.')], blocked.length ? 0 : 1);
    }, 1, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('geo-snippet-controls', 'Restrictions d’extraits pour les moteurs', undefined,
    'Les directives sont présentées par agent. Une restriction peut être volontaire ; aucune pénalité automatique.', sources.ai, (m, context) => {
      if (!context.response) return missing('Les en-têtes HTTP n’ont pas pu être inspectés.');
      const dirs = directives(m, context.response.responseHeaders || []);
      const restricted = dirs.filter(d => /\b(noindex|none|nosnippet|max-snippet|max-image-preview|max-video-preview)\b/i.test(d.value));
      const elements = m.nodes.filter(n => attr(n, 'data-nosnippet') !== undefined);
      return result([...restricted.map(d => row(`${d.origin} [${d.agent}]`, d.value, 'Vérifier que la restriction correspond à votre politique de diffusion.')),
        ...elements.map(n => row(location(n), 'data-nosnippet', 'Cette portion de contenu est exclue des extraits pour les moteurs qui prennent en charge cette directive.')),
        row('Périmètre', 'HTML initial et en-têtes observés ; les politiques varient selon le moteur.')]);
    }, 0, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('geo-identity-signals', 'Identification de l’éditeur et des auteurs', undefined,
    'Présence de déclarations, sans vérification de l’identité ni mesure d’autorité. Un auteur individuel n’est pas requis sur toutes les pages.', sources.content, m => {
      const entities = m.entities.filter(e => hasType(e, ['Person', 'Organization', 'LocalBusiness']) || e.author || e.publisher);
      return result(entities.length ? entities.map(e => row(types(e).join(', '), clean(e.name || e.headline || e['@id'] || 'Auteur/éditeur déclaré'),
        'Vérifier que ces informations sont exactes et accessibles aux lecteurs.')) : [row('Identité', 'Aucun signal JSON-LD reconnu',
        'Vérifier manuellement les mentions de l’entreprise ou de l’auteur si pertinentes. Leur absence en JSON-LD ne prouve pas leur absence sur le site.')]);
    }),
  definition('geo-date-signals', 'Dates éditoriales déclarées', undefined,
    'Inventaire des dates déclarées. Une date récente n’est pas en soi une preuve de qualité et aucune date n’est imposée aux pages intemporelles.', sources.content, m => {
      const items = m.entities.flatMap(e => ['datePublished', 'dateModified'].filter(k => e[k]).map(k => row(types(e).join(', '), `${k} : ${e[k]}`,
        'Vérifier la cohérence avec les dates visibles ; modifier la date uniquement après une réelle mise à jour.')));
      return result(items.length ? items : [row('Dates', 'Aucune date éditoriale JSON-LD détectée', 'À vérifier uniquement si pertinent pour ce contenu.')]);
    }),
  definition('geo-content-review', 'Le contenu répond clairement au besoin du lecteur', undefined,
    'Vérification manuelle : réponses précises, faits vérifiables, sources utiles et informations propres au sujet. Ni FAQ, ni longueur minimale, ni llms.txt imposés.', sources.ai,
    () => result([], null, {scoreDisplayMode: 'manual'})),
];

export {row, result, missing};
