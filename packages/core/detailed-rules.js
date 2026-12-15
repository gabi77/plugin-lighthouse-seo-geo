import {attr, clean, text, location, types, directives, elementEvidence} from './document.js';

const google = 'https://developers.google.com/search/docs/';
export const references = {
  canonical: google + 'crawling-indexing/consolidate-duplicate-urls',
  robots: google + 'crawling-indexing/robots-meta-tag',
  hreflang: google + 'specialty/international/localized-versions',
  product: google + 'appearance/structured-data/product-snippet',
  breadcrumb: google + 'appearance/structured-data/breadcrumb',
  article: google + 'appearance/structured-data/article',
  schema: google + 'appearance/structured-data/sd-policies',
  images: google + 'appearance/google-images',
  links: google + 'crawling-indexing/links-crawlable',
};
const artifacts = ['MainDocumentContent', 'URL'];
const network = [...artifacts, 'DevtoolsLog'];
const arr = value => value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];
const isText = value => typeof value === 'string' && !!value.trim();
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const isHttp = value => { try { return /^https?:$/.test(new URL(value).protocol); } catch { return false; } };
const absolute = (value, base) => { try { return new URL(value, base).href; } catch { return null; } };
const observed = value => value === undefined ? '(absent)' : JSON.stringify(value)?.slice(0, 500) || String(value);
const finding = (element, value, expected, correction, priority = 'Erreur', basis = 'Exigence Google') =>
  ({element, observation: observed(value), expected, correction, priority, basis});
const elementFinding = (node, ...args) => ({...finding(location(node), ...args), ...elementEvidence(node)});
const info = (element, value, expected, correction) => finding(element, value, expected, correction, 'Information', 'Diagnostic');
const output = (items, scored = false) => ({items, score: scored ? (items.some(i => i.priority === 'Erreur') ? 0 : 1) : null});
const unknown = reason => ({score: null, scoreDisplayMode: 'informative', displayValue: 'Non vérifié',
  items: [finding('Périmètre', reason, 'Données disponibles et interprétables', 'Inspecter avec les outils Google ou compléter la collecte.', 'Non vérifié', 'Limite de couverture')]});
const noMatch = () => ({score: null, notApplicable: true, items: []});
const rule = (id, title, source, run, {weight = 0, networkData = false, limitation = 'Contrôle local uniquement.'} = {}) => ({
  id, title, failureTitle: weight ? `${title} : anomalies détectées` : undefined,
  description: limitation, source, run, weight, artifacts: networkData ? network : artifacts,
  basis: weight ? 'Exigence technique documentée' : 'Recommandation ou diagnostic', reviewedAt: '2026-09-30',
});

// Split RFC-style Link fields without cutting commas inside URI references or quoted strings.
export function httpLinks(headers = []) {
  const links = [];
  for (const header of headers.filter(h => h.name.toLowerCase() === 'link')) {
    let quoted = false, angle = false, escaped = false, buffer = '';
    const parts = [];
    for (const ch of header.value) {
      if (ch === ',' && !quoted && !angle) { parts.push(buffer); buffer = ''; continue; }
      buffer += ch;
      if (escaped) { escaped = false; continue; }
      if (ch === '\\' && quoted) { escaped = true; continue; }
      if (ch === '"') quoted = !quoted;
      if (!quoted && ch === '<') angle = true;
      if (!quoted && ch === '>') angle = false;
    }
    parts.push(buffer);
    for (const part of parts) {
      const match = part.trim().match(/^<([^>]*)>(.*)$/s);
      if (!match) continue;
      const rel = match[2].match(/;\s*rel\s*=\s*(?:"([^"]*)"|([^;\s]+))/i);
      if (rel) links.push({href: match[1], rel: (rel[1] || rel[2]).toLowerCase().split(/\s+/), raw: part.trim()});
    }
  }
  return links;
}

function records(model, names) {
  return model.entityRecords.filter(r => types(r.value).some(t => names.includes(t)));
}
// Preserve the existing display path; expose the owning entity independently.
function jsonLdEvidence(record) {
  return {...elementEvidence(record.node), jsonLdEntityPath:record.path,
    entityTypes:types(record.value), schemaContextSupported:record.schemaContext};
}
function schemaCheck(model, names, check, scored = true) {
  const matches = records(model, names);
  if (!matches.length) return noMatch();
  const items = [];
  let unsupported = false;
  for (const record of matches) {
    const start=items.length;
    if (!record.schemaContext) {
      unsupported = true;
      items.push(finding(record.path, record.value['@type'], 'Contexte Schema.org simple pris en charge',
        'Valider ce contexte avec Rich Results Test ; les alias et contextes externes ne sont pas développés ici.', 'Non vérifié', 'Limite de couverture'));
    } else {
      check(record.value, `${location(record.node)} · ${record.path}`, items);
    }
    for (let i=start;i<items.length;i++) {
      const row=items[i];
      // A dereferenced Offer can provide its own source evidence.
      const evidence = {...jsonLdEvidence(record),...row};
      const prefix = evidence.jsonLdEntityPath;
      const label = row.element;
      // The internal label is constructed by these rules, not user-provided text.
      const displayPrefix = `${location(record.node)} · ${prefix}`;
      const sourcePrefix = row.jsonLdEntityPath ? row.jsonLdDisplayPrefix : displayPrefix;
      const propertyPath = label === prefix ? prefix : sourcePrefix && label.startsWith(sourcePrefix) ? prefix + label.slice(sourcePrefix.length) : null;
      delete evidence.jsonLdDisplayPrefix;
      items[i]={...evidence,jsonLdPropertyPath:propertyPath};
    }
  }
  // Mixed supported/unsupported entities must not be advertised as wholly validated.
  if (!items.length) return noMatch();
  if (unsupported || items.some(i => i.priority === 'Non vérifié')) {
    if (scored && items.some(i => i.priority === 'Erreur')) return {...output(items, true), displayValue: 'Erreurs certaines ; vérification partielle'};
    return {...output(items), scoreDisplayMode: 'informative', displayValue: 'Vérification partielle'};
  }
  return output(items, scored);
}

export const detailedSeoRules = [
  rule('seo-robots-conflicts', 'Directives robots : contradictions et effet restrictif', references.robots, (m, c) => {
    if (!c.response) return unknown('En-têtes HTTP absents');
    const relevant = directives(m, c.response.responseHeaders).filter(d => ['*', 'googlebot'].includes(d.agent));
    const tokens = relevant.flatMap(d => d.tokens.flatMap(t => t === 'none' ? ['noindex', 'nofollow'] : t === 'all' ? ['index', 'follow'] : [t]));
    const items = [];
    for (const [allow, deny] of [['index', 'noindex'], ['follow', 'nofollow']]) {
      if (tokens.includes(allow) && tokens.includes(deny)) items.push(finding(`Googlebot : ${allow}/${deny}`,
        relevant.map(d => `${d.origin} [${d.agent}] ${d.value}`).join(' | '), `${deny} prime`,
        'Aligner le thème, les extensions et les en-têtes serveur sur la politique souhaitée.', 'Avertissement', 'Comportement Google documenté'));
    }
    return output(items.length ? items : [info('Googlebot', 'Aucune contradiction index/noindex ou follow/nofollow observée',
      'Directives génériques et Googlebot combinées', 'Vérifier la politique avant toute modification.')]);
  }, {networkData: true, limitation: 'Analyse des combinaisons génériques et Googlebot. Les règles d’autres robots restent indépendantes.'}),

  rule('seo-robots-parameters', 'Valeurs des paramètres de prévisualisation Google', references.robots, (m, c) => {
    if (!c.response) return unknown('En-têtes HTTP absents');
    const items = [];
    for (const d of directives(m, c.response.responseHeaders).filter(d => ['*', 'googlebot'].includes(d.agent))) {
      for (const match of d.value.matchAll(/\b(max-snippet|max-video-preview|max-image-preview)\s*:\s*([^,\s]*)/gi)) {
        const name = match[1].toLowerCase(), value = match[2].toLowerCase();
        const valid = name === 'max-image-preview' ? ['none', 'standard', 'large'].includes(value) : /^(-1|\d+)$/.test(value);
        const expected = name === 'max-image-preview' ? 'none, standard ou large' : 'Entier positif ou nul, ou -1';
        items.push(finding(`${d.origin} [${d.agent}] ${name}`, value, expected,
          valid ? 'Conserver si cette limite correspond à votre politique.' : 'Corriger la valeur ; une directive non interprétable peut être ignorée.', valid ? 'Conforme' : 'Erreur'));
      }
    }
    return items.length ? output(items, true) : noMatch();
  }, {weight: 1, networkData: true, limitation: 'Vérifie max-snippet, max-image-preview et max-video-preview ; pas toutes les directives possibles.'}),

  rule('seo-canonical-http-consistency', 'Cohérence canonical entre HTML et en-têtes HTTP', references.canonical, (m, c) => {
    if (!c.response) return unknown('Réponse principale absente');
    const html = m.links.filter(l => l.rel.includes('canonical')).map(l => ({where: location(l.node), raw: l.href, url: m.resolve(l.href)}));
    const headers = httpLinks(c.response.responseHeaders).filter(l => l.rel.includes('canonical'))
      .map(l => ({where: 'En-tête HTTP Link', raw: l.href, url: absolute(l.href, c.response.url || m.url)}));
    if (!html.length && !headers.length) return noMatch();
    const declarations = [...html, ...headers];
    const targets = new Set(declarations.map(d => d.url));
    const items = declarations.map(d => finding(d.where, `${d.raw} → ${d.url}`, 'Une cible HTTP(S) cohérente entre les méthodes',
      'Aligner les canonical HTML et HTTP ; une cible externe peut être volontaire.',
      !isHttp(d.url) || !d.raw.trim() || targets.size > 1 ? 'Erreur' : 'Conforme'));
    return output(items, true);
  }, {weight: 2, networkData: true, limitation: 'Compare les déclarations locales ; ne visite pas la cible et ne détermine pas la canonical choisie par Google.'}),

  rule('seo-canonical-placement', 'Emplacement et forme des canonical HTML', references.canonical, m => {
    const links = m.links.filter(l => l.rel.includes('canonical'));
    if (!links.length) return noMatch();
    const items = links.map(l => {
      const inHead = l.node.parentNode?.tagName === 'head';
      return elementFinding(l.node, l.href, 'Balise dans head ; URL absolue recommandée',
        !inHead ? 'Déplacer la balise canonical dans head.' : !isHttp(l.href) ? 'Préférer une URL absolue pour éviter les erreurs de domaine ou de base.' : 'Aucune correction locale.',
        !inHead ? 'Erreur' : !isHttp(l.href) ? 'Avertissement' : 'Conforme', !inHead ? 'Exigence Google' : 'Recommandation Google');
    });
    return output(items, true);
  }, {weight: 1, limitation: 'Une canonical relative est prise en charge par Google mais déconseillée. Elle ne fait pas échouer ce contrôle.'}),

  rule('seo-hreflang-self-reference', 'Hreflang : référence à la page elle-même', references.hreflang, m => {
    const links = m.links.filter(l => l.rel.includes('alternate') && l.hreflang !== undefined);
    if (!links.length) return noMatch();
    const self = links.filter(l => absolute(l.href, m.baseUrl) === m.url);
    return output([finding('Ensemble hreflang', links.map(l => `${l.hreflang}: ${l.href}`).join(' | '),
      `Une déclaration pour la page courante : ${m.url}`, self.length ? 'Vérifier aussi la réciprocité sur les pages cibles.' :
        'Vérifier la canonical puis ajouter la version courante à l’ensemble hreflang si elle en fait partie.',
      self.length ? 'Conforme' : 'Avertissement', 'Recommandation Google')]);
  }, {limitation: 'Compare à l’URL finale observée. Les canonical alternatives et les liens de retour doivent être examinés séparément.'}),

  rule('seo-image-alternatives', 'Images : alternatives textuelles et contexte', references.images, m => {
    const images = m.all('img');
    if (!images.length) return noMatch();
    return output(images.map(n => {
      const alt = attr(n, 'alt');
      return finding(`${location(n)} · ${attr(n, 'src') || attr(n, 'data-src') || '(source absente)'}`, alt,
        'Alternative descriptive pour une image informative ; alt vide possible pour une image décorative',
        alt === undefined ? 'Déterminer le rôle de l’image puis renseigner alt.' : !clean(alt) ? 'Confirmer que l’image est décorative.' :
          'Vérifier la pertinence du texte par rapport à l’image et au contexte, sans accumulation de mots-clés.',
        alt === undefined ? 'Avertissement' : 'Information', 'Recommandation Google');
    }));
  }),

  rule('seo-anchor-specificity', 'Ancres : libellés génériques à contextualiser', references.links, m => {
    const generic = /^(ici|cliquez ici|en savoir plus|lire la suite|voir plus|click here|read more|learn more)$/i;
    const items = m.all('a').filter(n => generic.test(clean(text(n)))).map(n => elementFinding(n,
      `${clean(text(n))} → ${attr(n, 'href') || '(sans href)'}`, 'Texte de lien compréhensible dans son contexte',
      'Envisager un libellé décrivant la destination ; vérifier le contexte et le nom accessible avant de modifier.', 'Avertissement', 'Heuristique éditoriale'));
    return output(items.length ? items : [info('Ancres', 'Aucun libellé de la liste générique reconnu', 'Évaluation sémantique manuelle', 'Cette heuristique ne certifie pas la qualité de toutes les ancres.')]);
  }),

  rule('seo-jsonld-context', 'JSON-LD : portée de la validation Schema.org', references.schema, m => {
    if (!m.json.length) return noMatch();
    return output(m.entityRecords.map(r => ({...jsonLdEvidence(r),...finding(`${location(r.node)} · ${r.path}`, r.value['@type'],
      'Contexte Schema.org simple, sans expansion distante ni alias', r.schemaContext ?
        'Les contrôles par profil peuvent analyser cet objet ; compléter avec Rich Results Test.' :
        'Contexte absent ou non pris en charge : aucun verdict complet sur cet objet.', r.schemaContext ? 'Information' : 'Non vérifié', 'Limite de couverture')})));
  }),

  rule('seo-product-required-fields', 'Product : propriétés de base des extraits produit', references.product, m => schemaCheck(m, ['Product'], (e, path, items) => {
    items.push(finding(`${path}.name`, e.name, 'Nom du produit non vide', 'Renseigner le nom réel du produit.', isText(e.name) ? 'Conforme' : 'Erreur'));
    const fields = ['offers', 'review', 'aggregateRating'].filter(k => arr(e[k]).some(v => isObject(v)));
    items.push(finding(path, fields, 'Au moins offers, review ou aggregateRating', 'Déclarer une des trois propriétés avec des données réelles et complètes.', fields.length ? 'Conforme' : 'Erreur'));
    for (const field of ['review', 'aggregateRating']) if (e[field]) items.push(finding(`${path}.${field}`, e[field],
      'Validation spécifique des avis/notes et contenu visible', 'Vérifier les propriétés imbriquées dans Rich Results Test ; ce contrôle ne valide pas les avis.', 'Non vérifié', 'Limite de couverture'));
  }), {weight: 2, limitation: 'Contrôle name et présence d’une branche offers/review/aggregateRating. Pas de certification complète Product ni merchant listings.'}),

  rule('seo-product-offer-prices', 'Product : prix des Offer et AggregateOffer', references.product, m => schemaCheck(m, ['Product'], (e, path, items) => {
    arr(e.offers).forEach((raw, i) => {
      const offer = m.dereference(raw);
      const definition = raw?.['@id'] && Object.keys(raw).length === 1 && offer !== raw
        ? m.entityRecords.find(r => r.value['@id'] && m.resolve(r.value['@id']) === m.resolve(raw['@id'])) : null;
      const p = definition ? `${location(definition.node)} · ${definition.path}` :
        Array.isArray(e.offers) ? `${path}.offers[${i}]` : `${path}.offers`;
      const source = definition ? {...jsonLdEvidence(definition),jsonLdDisplayPrefix:p} : {};
      const add = (...args) => items.push({...finding(...args),...source});
      if (!isObject(offer) || !types(offer).some(t => ['Offer', 'AggregateOffer'].includes(t))) {
        add(p, raw, 'Offer ou AggregateOffer résoluble', 'Compléter le type ou résoudre la référence @id.', 'Non vérifié', 'Limite de couverture'); return;
      }
      const aggregate = types(offer).includes('AggregateOffer');
      const spec = m.dereference(offer.priceSpecification);
      const price = aggregate ? offer.lowPrice : offer.price ?? spec?.price;
      const valid = (typeof price === 'number' && Number.isFinite(price) || typeof price === 'string' && /^\d+(?:\.\d+)?$/.test(price)) && Number(price) >= 0;
      add(`${p}.${aggregate ? 'lowPrice' : offer.price != null || !spec ? 'price' : 'priceSpecification.price'}`, price,
        'Nombre positif ou nul, séparateur décimal point', 'Déclarer le prix réel ; 0 est accepté pour un produit gratuit.', valid ? 'Conforme' : 'Erreur');
      const currency = offer.priceCurrency ?? spec?.priceCurrency;
      add(`${p}.${offer.priceCurrency != null || !spec ? 'priceCurrency' : 'priceSpecification.priceCurrency'}`, currency, 'Code de devise sur 3 lettres (syntaxe uniquement)',
        'Utiliser le code ISO 4217 correspondant, par exemple EUR.', /^[A-Z]{3}$/.test(currency || '') ? 'Conforme' : aggregate ? 'Erreur' : 'Avertissement',
        aggregate ? 'Exigence Google' : 'Recommandation Google pour Product snippets');
    });
  }), {weight: 2, limitation: 'Profil Product snippets. Offer : devise recommandée ; AggregateOffer : devise exigée. Références @id locales simples. Pas de vérification du prix visible ni des stocks.'}),

  rule('seo-breadcrumb-required-fields', 'BreadcrumbList : propriétés des éléments du fil d’Ariane', references.breadcrumb, m => schemaCheck(m, ['BreadcrumbList'], (e, path, items) => {
    const list = arr(e.itemListElement).map(v => m.dereference(v));
    items.push(finding(`${path}.itemListElement`, `${list.length} éléments`, 'Au moins deux ListItem',
      'Décrire un parcours de navigation pertinent avec au moins deux éléments.', list.length >= 2 ? 'Conforme' : 'Erreur'));
    list.forEach((entry, i) => {
      const item = isObject(entry) ? entry : {}, nested = m.dereference(item.item);
      const p = `${path}.itemListElement[${i}]`;
      items.push(finding(`${p}.@type`, item['@type'], 'ListItem', 'Déclarer le type ListItem.', types(item).includes('ListItem') ? 'Conforme' : 'Erreur'));
      items.push(finding(`${p}.position`, item.position, `Position entière ${i + 1}`, 'Renseigner les positions dans l’ordre à partir de 1.', Number.isInteger(item.position) && item.position === i + 1 ? 'Conforme' : 'Erreur'));
      const name = item.name ?? nested?.name;
      items.push(finding(`${p}.name`, name, 'Nom du ListItem ou du Thing contenu dans item', 'Renseigner un nom lisible.', isText(name) ? 'Conforme' : 'Erreur'));
      if (i < list.length - 1 || item.item !== undefined) {
        const target = typeof nested === 'string' ? nested : nested?.['@id'];
        items.push(finding(`${p}.item`, target, 'URL HTTP(S) ou objet Thing avec @id ; facultatif pour le dernier élément',
          'Renseigner l’URL de la page correspondante.', isText(target) && isHttp(absolute(target, m.baseUrl)) ? 'Conforme' : 'Erreur'));
      }
    });
  }), {weight: 2, limitation: 'Validation locale des champs essentiels ; ne vérifie pas la pertinence du parcours ni l’accessibilité des cibles.'}),

  rule('seo-article-recommendations', 'Article : recommandations de balisage Google', references.article, m => schemaCheck(m, ['Article', 'NewsArticle', 'BlogPosting'], (e, path, items) => {
    for (const field of ['headline', 'image', 'author', 'datePublished', 'dateModified']) {
      const present = arr(e[field]).length > 0 && e[field] !== '';
      items.push(finding(`${path}.${field}`, e[field], 'Propriété recommandée si pertinente et exacte',
        'Renseigner une valeur fidèle au contenu ; ne pas inventer d’auteur, d’image ou de date.', present ? 'Information' : 'Avertissement', 'Recommandation Google'));
    }
    arr(e.author).forEach((raw, i) => {
      const author = m.dereference(raw);
      items.push(finding(`${path}.author[${i}]`, author, 'Person ou Organization, nom et URL de profil conseillés',
        'Identifier chaque auteur séparément et vérifier sa correspondance avec la page visible.', 'Information', 'Recommandation Google'));
    });
  }, false), {limitation: 'Google ne définit pas de propriété obligatoire pour Article dans cette documentation. Conseils uniquement, sans pénalité ni promesse de résultat enrichi.'}),
];
