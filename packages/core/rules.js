import {IntlMessageFormat} from 'intl-messageformat';
const countFormatters = new Map();
const formatCount = (pattern, values) => {
  let formatter = countFormatters.get(pattern);
  if (!formatter) {
    formatter = new IntlMessageFormat(pattern, 'fr-FR');
    if (countFormatters.size >= 32) countFormatters.delete(countFormatters.keys().next().value);
    countFormatters.set(pattern, formatter);
  }
  return formatter.format(values);
};
import {attr, clean, text, location, types, directives, snippetEvidence, elementEvidence} from './document.js';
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
  organization: 'https://developers.google.com/search/docs/appearance/structured-data/organization',
  article: 'https://developers.google.com/search/docs/appearance/structured-data/article',
  images: 'https://developers.google.com/search/docs/appearance/google-images',
  video: 'https://developers.google.com/search/docs/appearance/video',
  content: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  ai: 'https://developers.google.com/search/docs/appearance/ai-features',
  aiGuide: 'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide',
  bing: 'https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a',
  lang: 'https://www.w3.org/International/questions/qa-html-language-declarations',
};
const row = (element, observation, correction = 'Aucune correction automatique proposée.', priority = 'Information') =>
  ({element, observation: clean(observation).slice(0, 1200), correction, priority});
const elementRow = (node, ...args) => ({...row(location(node), ...args), ...elementEvidence(node)});
const result = (items, score = null, extra = {}) => ({items, score, ...extra});
const missing = message => result([row('Collecte', message, 'Relancer avec la configuration avancée.', 'Non vérifié')], null,
  {scoreDisplayMode: 'informative', displayValue: 'Non vérifié'});
const httpUrl = value => { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } };
const hasType = (entity, names) => types(entity).some(t => names.includes(t));
const values = value => value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const entityName = entity => clean(entity?.name || entity?.headline || entity?.['@id'] || '(sans nom)');
// Compare only calendar dates with calendar dates, or explicit instants with instants.
// Date.parse alone accepts non-ISO strings and silently normalizes impossible dates.
const dateValue = value => {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:\d{2})?)?$/.exec(value);
  if (!match) return null;
  const [,y,m,d,h,min,s,f,zone] = match;
  const date = new Date(0);
  date.setUTCFullYear(Number(y), Number(m)-1, Number(d));
  if (date.getUTCFullYear() !== Number(y) || date.getUTCMonth() !== Number(m)-1 || date.getUTCDate() !== Number(d)) return null;
  if (h === undefined) return {kind:'date', value:date.getTime()};
  if (+h > 23 || +min > 59 || +(s || 0) > 59) return null;
  if (zone && zone !== 'Z' && (+zone.slice(1,3)>23 || +zone.slice(4)>59)) return null;
  if (!zone) return {kind:'local', value:null};
  // Normalize optional seconds and preserve explicit offset; JS stores millisecond precision.
  const instant = Date.parse(y+'-'+m+'-'+d+'T'+h+':'+min+':'+(s||'00')+(f?'.'+f:'')+zone);
  return Number.isFinite(instant) ? {kind:'instant',value:instant} : null;
};
const definition = (id, title, failureTitle, description, source, run, weight = 0, artifacts = ['MainDocumentContent', 'URL']) =>
  ({id, title, failureTitle, description, source, run, weight, artifacts});

export const seoRules = [
  definition('seo-title-details', 'Une seule déclaration du titre HTML dans le head', 'Plusieurs titres HTML dans le head',
    'Contrôle du HTML initial. La longueur est informative : aucune limite arbitraire de caractères.', sources.title, m => {
      const titles = m.titles;
      if (!titles.length || (titles.length === 1 && !clean(text(titles[0])))) return result([row('document-title', 'Voir le contrôle Lighthouse natif.')], null, {notApplicable: true});
      return result(titles.map(n => elementRow(n, `${clean(text(n))} (${clean(text(n)).length} caractères)`,
        'Conserver un titre unique, descriptif et propre à la page.', titles.length > 1 ? 'Erreur' : 'Conforme')), titles.length === 1 ? 1 : 0);
    }, 2),
  definition('seo-description-details', 'Une seule déclaration de description dans le HTML initial', 'Plusieurs descriptions dans le HTML initial',
    'La description peut servir à produire un extrait ; elle ne garantit pas celui affiché par le moteur.', sources.snippet, m => {
      const metas = m.metas.filter(x => x.name === 'description');
      if (!metas.length || (metas.length === 1 && !clean(metas[0].content))) return result([row('meta-description', 'Voir le contrôle Lighthouse natif.')], null, {notApplicable: true});
      return result(metas.map(x => elementRow(x.node, `${x.content} (${x.content.length} caractères)`,
        'Rédiger une description unique et fidèle au contenu.', metas.length > 1 ? 'Erreur' : 'Conforme')), metas.length === 1 ? 1 : 0);
    }, 1),
  definition('seo-canonical-details', 'La canonical HTML déclarée est exploitable', 'La canonical HTML est vide, invalide ou multiple',
    'Vérifie la déclaration HTML locale. La cible et les canonical HTTP ne sont pas vérifiées ; une canonical externe peut être légitime.', sources.canonical, m => {
      const links = m.links.filter(l => l.rel.includes('canonical'));
      if (!links.length) return result([row('canonical HTML', 'Non déclarée', 'Définir une stratégie si des URL dupliquées existent.')], null,
        {scoreDisplayMode: 'informative', displayValue: 'Non déclarée — décision contextuelle'});
      const valid = links.length === 1 && !!clean(links[0].href) && httpUrl(m.resolve(links[0].href)) && !new URL(m.resolve(links[0].href)).hash;
      return result(links.map(l => elementRow(l.node, `${l.href || '(vide)'} → ${m.resolve(l.href) || 'URL invalide'}`,
        'Conserver une canonical HTTP(S) unique sans fragment ; vérifier sa cible.')), valid ? 1 : 0);
    }, 2),
  definition('seo-indexability-details', 'Directives d’indexation propres à Googlebot', undefined,
    'Diagnostic complémentaire : déclarations Googlebot explicites et restrictions génériques combinées. Le statut HTTP et le verdict global relèvent des audits natifs Lighthouse. Ne prouve pas l’indexation.', sources.robots, (m, context) => {
      if (!context.response) return missing('Réponse HTTP principale introuvable.');
      const relevant = directives(m, context.response.responseHeaders || []).filter(d => ['*', 'googlebot'].includes(d.agent));
      // The native audit owns HTTP status and generic indexing. A scoped declaration
      // is the additional evidence; include generic restrictions only in that context.
      if (!relevant.some(d => d.agent === 'googlebot')) return result([row('is-crawlable', 'Aucune déclaration Googlebot spécifique dans le périmètre analysé ; consulter is-crawlable.')], null, {notApplicable: true});
      const blocking = relevant.filter(d => d.tokens.some(t => ['noindex', 'none'].includes(t)));
      return result(relevant.map(d => ({...row(`${d.origin} [${d.agent}]`, d.value,
        'Vérifier la politique Googlebot attendue ; les directives restrictives priment.', blocking.includes(d) ? 'À vérifier' : 'Information'), agent:d.agent, directiveTokens:d.tokens, origin:d.origin,
        noindex:d.tokens.includes('noindex')||d.tokens.includes('none'),
        nofollow:d.tokens.includes('nofollow')||d.tokens.includes('none'), relatedNativeAudit:'is-crawlable'})));
    }, 0, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('seo-heading-structure', 'Structure des titres du HTML initial', undefined,
    'Diagnostic éditorial : plusieurs H1 ou un saut de niveau ne constituent pas automatiquement une erreur SEO.', sources.title, m => {
      const headings = m.nodes.filter(n => /^h[1-6]$/.test(n.tagName));
      return result(headings.length ? headings.map(n => elementRow(n, clean(text(n)) || '(vide)',
        'Vérifier que les titres décrivent et organisent le contenu.')) : [row('H1–H6', 'Aucun titre dans le HTML initial', 'Vérifier aussi le contenu rendu.')]);
    }),
  definition('seo-link-details', 'Diagnostic des liens HTML', undefined,
    'Inspecte les ancres du HTML initial. Ne visite pas les cibles et ne prétend pas détecter tous les liens cassés.', sources.links, m => {
      const issues = m.all('a').flatMap(n => {
        const href = attr(n, 'href');
        const label = clean(attr(n, 'aria-label') || text(n) || '');
        const imageAlt = (n.childNodes || []).some(c => c.tagName === 'img' && clean(attr(c, 'alt')));
        if (href === undefined || /^\s*javascript:/i.test(href)) return [elementRow(n, `href : ${href ?? '(absent)'}`,
          'Pour naviguer vers une page, utiliser <a href="/destination">Libellé</a>.', 'À vérifier')];
        if (!label && !imageAlt && !attr(n, 'aria-labelledby')) return [elementRow(n, href,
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
      return result([row('html[lang]', lang || '(absent)', 'Déclarer la langue réelle, par exemple <html lang="fr">.', valid ? 'Conforme' : 'À vérifier')], null);
    }),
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
        return elementRow(l.node, `${l.hreflang || '(langue vide)'} → ${l.href || '(URL vide)'}`,
          'Utiliser une langue BCP 47 (ou x-default), une URL absolue et vérifier les liens de retour.', ok ? 'Information' : 'Élevée');
      });
      return result(items, valid ? 1 : 0);
    }, 1),
  definition('seo-jsonld-syntax', 'Les blocs JSON-LD ont une syntaxe JSON valide', 'Un bloc JSON-LD contient du JSON invalide',
    'Validation syntaxique uniquement : ne certifie ni Schema.org ni l’éligibilité aux résultats enrichis. Microdata et RDFa non analysés.', sources.schema, m => {
      if (!m.json.length) return result([], null, {notApplicable: true});
      return result(m.json.map(j => elementRow(j.node, j.error || 'JSON valide',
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
          absent.length ? `Vérifier selon le profil : ${absent.join(', ')} — champs à renseigner selon le contexte, sans obligation générale.` :
            'Comparer au contenu visible et aux exigences officielles du type.');
      });
      return result(items.length ? items : [row('JSON-LD', 'Aucun objet typé détecté', 'Ajouter un balisage seulement si un type pertinent existe.')]);
    }),
  ...detailedSeoRules,
];

export const geoRules = [
  definition('geo-indexability', 'Indexabilité Google : diagnostic SEO associé', undefined,
    'Consulter seo-indexability-details pour le statut HTTP et les directives applicables à Googlebot.', sources.ai,
    () => result([row('seo-indexability-details', 'Prérequis partagé avec la catégorie SEO avancé.')])),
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
      const dirs = directives(m, context.response?.responseHeaders || []);
      const restricted = dirs.filter(d => /\b(noindex|none|nosnippet|max-snippet|max-image-preview|max-video-preview)\b/i.test(d.value));
      const elements = m.nodes.filter(n => attr(n, 'data-nosnippet') !== undefined);
      return result([...(!context.response ? missing('Les en-têtes HTTP n’ont pas pu être inspectés.').items : []), ...restricted.map(d => row(`${d.origin} [${d.agent}]`, d.value, 'Vérifier que la restriction correspond à votre politique de diffusion.')),
        ...elements.map(n => ({...elementRow(n, 'data-nosnippet', 'Cette portion de contenu est exclue des extraits pour les moteurs qui prennent en charge cette directive.'), ...snippetEvidence(n)})),
        row('Périmètre', 'HTML initial et en-têtes observés ; les politiques varient selon le moteur.')]);
    }, 0, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('geo-identity-signals', 'Entités d’identité déclarées', undefined,
    'Inventorie les identités JSON-LD et examine les références sameAs et les identifiants communs à Person et Organization/LocalBusiness. Aucune identité ni URL distante n’est vérifiée ; aucun champ facultatif n’est imposé.', sources.organization, m => {
      const records = m.entityRecords.filter(r => hasType(r.value, ['Person', 'Organization', 'LocalBusiness', 'WebSite', 'ProfilePage']));
      if (!records.length) return result([row('Identité', 'Aucune entité d’identité JSON-LD reconnue',
        'Déclarer uniquement les entités réellement utiles et exactes ; leur absence en JSON-LD ne prouve pas une absence d’identité sur le site.')]);
      const items = [], references = new Map();
      const action = 'Vérifier que cette URL identifie réellement l’entité ; aucune requête distante.';
      const review = 'Vérifier localement les déclarations et distinguer les identités si nécessaire. Une référence commune ne prouve pas une erreur.';
      const absoluteHttp = value => {
        if(typeof value !== 'string' || !/^https?:\/\//i.test(value)) return null;
        try {
          const u = new URL(value);
          return u.hostname && !u.username && !u.password ? u.href : null;
        } catch { return null; }
      };
      const remember = (kind, url, record, field) => {
        if (!kind || !url) return;
        const key = field + '\u0000' + url;
        if(!references.has(key)) references.set(key, {field, url, person:[], organization:[]});
        references.get(key)[kind].push(record.path);
      };
      let sameAsCount = 0, limited = records.length > 50;
      for (const record of records.slice(0,50)) {
        const e = record.value;
        const fields = ['@id', 'name', 'url', 'logo', 'sameAs', 'alternateName', 'address', 'telephone'].filter(k => e[k] !== undefined);
        items.push(row(record.path, types(e).join(', ') + ' — ' + entityName(e) + ' — ' + (fields.join(', ') || '(aucun champ d’identité complémentaire)'),
          'Vérifier que les identifiants, URL et profils externes déclarés correspondent bien à la même entité.', 'Information'));
        if(!record.schemaContext){
          items.push(row(record.path, 'Contexte JSON-LD non interprété ; identité non vérifiée.', review, 'Non vérifié'));
          continue;
        }
        const person = hasType(e,['Person']), organization = hasType(e,['Organization','LocalBusiness']);
        const kinds = [...(person ? ['person'] : []), ...(organization ? ['organization'] : [])];
        const id = typeof e['@id']==='string' && clean(e['@id']) ? absoluteHttp(m.resolve(e['@id'])) : null;
        for(const kind of kinds) remember(kind,id,record,'@id');
        if(!Object.hasOwn(e,'sameAs')) continue;
        const declarations = Array.isArray(e.sameAs) ? e.sameAs : [e.sameAs];
        for(const value of declarations){
          if(sameAsCount>=100){limited=true;break;}
          sameAsCount++;
          const url = absoluteHttp(value);
          items.push(row(record.path+'.sameAs', url ? 'URL sameAs HTTP(S) déclarée'+' — '+url :
            'Valeur sameAs non interprétée comme URL HTTP(S) absolue', action, url?'Information':'Non vérifié'));
          for(const kind of kinds) remember(kind,url,record,'sameAs');
        }
      }
      // A shared identifier between different kinds of entity deserves manual review,
      // not a failure score. Shared names and repeated declarations alone are not conflicts.
      const conflicts = [];
      for(const {field,url,person,organization} of references.values()){
        if(person.length && organization.length) conflicts.push(row(field, 'Référence commune à une personne et une organisation'+' — '+url+' — '+person[0]+' / '+organization[0],review,'À vérifier'));
      }
      if(limited) conflicts.unshift(row('Identité','Collecte des identités limitée à 50 entités ou 100 valeurs sameAs.',review,'Non vérifié'));
      return result([...conflicts,...items]);
    }),
  definition('geo-entity-linking', 'Relations JSON-LD et provenance éditoriale', undefined,
    'Examine les relations JSON-LD, citation/isBasedOn et les éléments HTML cite, q[cite] et blockquote[cite]. Ne vérifie ni la visibilité réelle, ni les sources distantes, ni la véracité, ni les citations des moteurs IA.', sources.schema, m => {
      const relations = ['author', 'publisher', 'isPartOf', 'brand', 'mainEntity', 'about'];
      const items = [];
      for (const record of m.entityRecords) {
        for (const relation of relations) for (const raw of values(record.value[relation])) {
          const resolved = isObject(raw) ? m.dereference(raw) : raw;
          const idOnly = isObject(raw) && !!raw['@id'] && Object.keys(raw).every(k => ['@id', '@context'].includes(k));
          const resolvedLocally = !idOnly || (isObject(resolved) && Object.keys(resolved).some(k => !['@id', '@context'].includes(k)));
          const target = isObject(resolved) ? `${types(resolved).join(', ') || 'objet'} — ${entityName(resolved)}` : clean(resolved);
          items.push(row(`${record.path}.${relation}`, target || '(vide)',
            idOnly && !resolvedLocally ? 'La référence @id n’est pas résolue localement ; vérifier la cible et le graphe complet.' :
              'Vérifier que la relation décrit bien le contenu visible et que les @id restent stables.', resolvedLocally ? 'Information' : 'À vérifier'));
        }
      }

      // Provenance is declared evidence, not proof of factual accuracy or source quality.
      // Keep this separate from ordinary links and from native Lighthouse checks.
      const provenance = [];
      const targets = new Map();
      for (const record of m.entityRecords) {
        const id = typeof record.value['@id'] === 'string' && clean(record.value['@id']) ? m.resolve(record.value['@id']) : null;
        if (!id) continue;
        if (!targets.has(id)) targets.set(id, []);
        targets.get(id).push(record);
      }
      const action = 'Aucune vérification distante ; contrôler la correspondance avec le contenu et la fiabilité de la source.';
      const webUrl = value => {
        if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return null;
        try { const url = new URL(value); return url.hostname ? url.href : null; } catch { return null; }
      };
      let limited = false;
      records: for (const record of m.entityRecords) {
        for (const property of ['citation', 'isBasedOn']) {
          if (!Object.hasOwn(record.value, property)) continue;
          for (const raw of values(record.value[property])) {
            if (provenance.length >= 100) { limited = true; break records; }
            const element = `${record.path}.${property}`;
            let label = 'Valeur non interprétée', evidence = '', priority = 'Non vérifié';
            if (!record.schemaContext) {
              label = 'Contexte JSON-LD non interprété ; provenance non vérifiée.';
            } else if (typeof raw === 'string' && clean(raw)) {
              const url = webUrl(raw);
              if (url) { label = 'URL HTTP(S) déclarée'; evidence = url; priority = 'Information'; }
              else if (property === 'citation' && !/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
                label = 'Référence textuelle déclarée'; evidence = raw; priority = 'Information';
              }
            } else if (isObject(raw)) {
              const id = typeof raw['@id'] === 'string' && clean(raw['@id']) ? m.resolve(raw['@id']) : null;
              const referenceOnly = Object.keys(raw).every(k => ['@id', '@context'].includes(k));
              const candidates = id ? targets.get(id) || [] : [];
              const target = referenceOnly && candidates.length === 1 ? candidates[0] : null;
              const inline = m.entityRecords.find(r => r.value === raw);
              const resolved = referenceOnly ? target : inline;
              if (resolved?.schemaContext) {
                label = referenceOnly ? 'Référence @id locale unique' : 'Objet source déclaré';
                evidence = [entityName(resolved.value), webUrl(resolved.value.url) || webUrl(resolved.value['@id'])].filter(Boolean).join(' — ');
                priority = 'Information';
              } else if (referenceOnly && id) {
                label = 'Référence @id non résolue ou ambiguë'; evidence = id;
              } else if (inline && !inline.schemaContext) {
                label = 'Contexte JSON-LD non interprété ; provenance non vérifiée.';
              }
            }
            provenance.push(row(element, [label, evidence].filter(Boolean).join(' — '), action, priority));
          }
        }
      }
      if (limited) provenance.push(row('Provenance', 'Collecte des références de provenance limitée à 100 valeurs.', action, 'Non vérifié'));
      // Prioritize bounded provenance evidence in the shared report's 200-row table.
      items.unshift(...provenance);

      // Only explicit HTML citation semantics; ordinary links are not inferred as citations.
      const htmlEvidence = [];
      const ignored = new Set(['head','script','style','template','noscript','nav','aside','footer']);
      const htmlNamespace = 'http://www.w3.org/1999/xhtml';
      const hidden = n => ignored.has(n.tagName) || attr(n,'hidden') !== undefined ||
        (attr(n,'aria-hidden') || '').toLowerCase() === 'true' ||
        /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!important\s*)?(?:;|$)/i.test(attr(n,'style') || '');
      const allowed = node => { for(let n=node;n;n=n.parentNode) if(hidden(n)) return false; return true; };
      // Iterative, bounded extraction avoids recursively traversing arbitrary citation markup.
      const titleEvidence = node => {
        const stack = [node], parts = [];
        let visited = 0, length = 0;
        while(stack.length && visited < 2000 && length < 1200){
          const n=stack.pop(); visited++;
          if(hidden(n))continue;
          if(n.nodeName==='#text'){
            const value=n.value || '';
            parts.push(value.slice(0,1200-length)); length+=value.length;
          }else{
            for(let i=(n.childNodes || []).length-1;i>=0;i--)stack.push(n.childNodes[i]);
          }
        }
        return {value:clean(parts.join(' ')), partial:stack.length>0 || length>1200};
      };
      for(const node of m.nodes){
        if(node.namespaceURI!==htmlNamespace ||
           !(node.tagName==='cite' || (['q','blockquote'].includes(node.tagName) && attr(node,'cite')!==undefined)) ||
           !allowed(node)) continue;
        if(htmlEvidence.length>=50){
          htmlEvidence.push(row('Provenance','Collecte des preuves HTML limitée à 50 éléments.',action,'Non vérifié'));
          break;
        }
        if(node.tagName==='cite'){
          const {value,partial}=titleEvidence(node);
          const label=partial?'Texte de citation partiellement collecté.':value?'Titre d’œuvre cité dans le HTML':'Titre cité vide ou non interprété';
          htmlEvidence.push(elementRow(node,[label,value].filter(Boolean).join(' — '),action,value&&!partial?'Information':'Non vérifié'));
        }else{
          const raw=clean(attr(node,'cite'));
          const url=raw ? webUrl(m.resolve(raw)) : null;
          htmlEvidence.push(row(location(node)+ '[cite]',url ? 'Source de citation déclarée dans le HTML'+' — '+url : 'Attribut cite vide ou URL non HTTP(S)',action,url?'Information':'Non vérifié'));
        }
      }
      items.unshift(...htmlEvidence);


      return items.length ? result(items) : result([], null, {notApplicable: true});
    }),
  definition('geo-author-publisher-consistency', 'Auteurs et éditeurs des contenus éditoriaux', undefined,
    'Pour Article, NewsArticle et BlogPosting, inventorie les auteurs et l’éditeur sans imposer un auteur individuel aux autres types de page.', sources.article, m => {
      const articles = m.entities.filter(e => hasType(e, ['Article', 'NewsArticle', 'BlogPosting']));
      if (!articles.length) return result([], null, {notApplicable: true});
      const items = [];
      for (const article of articles) {
        const authors = values(article.author);
        const publishers = values(article.publisher);
        items.push(row('Article', entityName(article), 'Vérifier la cohérence avec le titre et le contenu visibles.'));
        if (!authors.length) items.push(row('author', 'Non déclaré dans ce bloc JSON-LD',
          'Pour un contenu éditorial signé, déclarer l’auteur réel lorsque cela correspond au contenu visible.', 'À vérifier'));
        for (const raw of authors) {
          const author = isObject(raw) ? m.dereference(raw) : raw;
          const detail = isObject(author) ? `${types(author).join(', ') || 'objet'} — ${entityName(author)} — url/sameAs : ${author.url || author.sameAs ? 'présent' : 'absent'}` : clean(author);
          items.push(row('author', detail || '(vide)', 'Relier si possible l’auteur à une identité stable et exacte.', 'Information'));
        }
        if (!publishers.length) items.push(row('publisher', 'Non déclaré dans ce bloc JSON-LD',
          'Déclarer l’éditeur uniquement lorsqu’il est applicable et identifiable.', 'À vérifier'));
        for (const raw of publishers) {
          const publisher = isObject(raw) ? m.dereference(raw) : raw;
          const detail = isObject(publisher) ? `${types(publisher).join(', ') || 'objet'} — ${entityName(publisher)} — logo : ${publisher.logo ? 'présent' : 'absent'}` : clean(publisher);
          items.push(row('publisher', detail || '(vide)', 'Vérifier la cohérence de l’éditeur et de son identité sur le site.', 'Information'));
        }
      }
      return result(items);
    }),
  definition('geo-date-signals', 'Dates éditoriales déclarées et cohérentes', undefined,
    'Contrôle la syntaxe et l’ordre datePublished/dateModified lorsque ces propriétés existent. Aucune date n’est imposée aux pages intemporelles.', sources.article, m => {
      const items = [];
      for (const e of m.entities) {
        const published = dateValue(e.datePublished);
        const modified = dateValue(e.dateModified);
        for (const key of ['datePublished', 'dateModified']) if (e[key] !== undefined) {
          const parsed = dateValue(e[key]);
          items.push(row(types(e).join(', ') || 'Entité', `${key} : ${e[key]}`,
            parsed === null ? 'Utiliser une date ISO 8601 valide et fidèle à la date visible.' : 'Vérifier la cohérence avec la date réellement affichée.',
            parsed === null ? 'À vérifier' : 'Information'));
        }
        if (published !== null && modified !== null && published.kind === modified.kind && published.kind !== 'local') items.push(row(types(e).join(', ') || 'Entité',
          `dateModified ${modified.value >= published.value ? 'postérieure ou égale' : 'antérieure'} à datePublished`,
          'dateModified ne devrait pas précéder datePublished pour le même contenu.', modified.value >= published.value ? 'Information' : 'À vérifier'));
      }
      return result(items.length ? items : [row('Dates', 'Aucune date éditoriale JSON-LD détectée',
        'À vérifier uniquement si une date de publication ou de mise à jour est pertinente pour ce contenu.')]);
    }),
  definition('geo-multimodal-readiness', 'Sources des médias et entités multimédias', undefined,
    'Diagnostic du HTML initial : sources déclarées et entités ImageObject/VideoObject. Les alternatives textuelles relèvent de Lighthouse Accessibility. Aucun quota de médias ni contrôle de disponibilité réseau.', sources.aiGuide, m => {
      const images = m.all('img');
      const videos = m.all('video');
      const imageObjects = m.entities.filter(e => hasType(e, ['ImageObject']));
      const videoObjects = m.entities.filter(e => hasType(e, ['VideoObject']));
      const items = [];
      if (images.length) {
        const missingSource = images.filter(n => !clean(attr(n, 'src') || attr(n, 'srcset'))).length;
        items.push(row('Images HTML', formatCount("{count, plural, one {# image} other {# images}} — sans src/srcset initial : {missingSource}", {count:images.length,missingSource}),
          'Vérifier les sources initiales et le chargement différé ; ce contrôle ne prouve pas qu’une image est indisponible.',
          missingSource ? 'À vérifier' : 'Information'));
      }
      if (videos.length) {
        const noPoster = videos.filter(n => !clean(attr(n, 'poster'))).length;
        const noSource = videos.filter(n => !clean(attr(n, 'src')) && !(n.childNodes || []).some(x => x.tagName === 'source' && clean(attr(x, 'src')))).length;
        items.push(row('Vidéos HTML', formatCount("{count, plural, one {# vidéo} other {# vidéos}} — poster absent : {noPoster} — source absente : {noSource}", {count:videos.length,noPoster,noSource}),
          'Vérifier l’accessibilité de la vidéo, sa miniature et ses métadonnées lorsqu’elles sont pertinentes.', noSource ? 'À vérifier' : 'Information'));
      }
      items.push(row('Données structurées multimédias', `ImageObject : ${imageObjects.length} — VideoObject : ${videoObjects.length}`,
        'Ajouter des données structurées seulement lorsqu’elles décrivent fidèlement un média présent ou pertinent.', 'Information'));
      return result(items);
    }),
  definition('geo-main-content-readiness', 'Le contenu principal est identifiable', undefined,
    'Diagnostic de structure : privilégie un contenu principal identifiable et un HTML lisible, sans exiger un balisage sémantique parfait ni un nombre minimal de mots.', sources.aiGuide, m => {
      const mains = m.nodes.filter(n => n.tagName === 'main' || (attr(n, 'role') || '').toLowerCase() === 'main');
      const headings = m.nodes.filter(n => /^h[1-6]$/.test(n.tagName));
      return result([
        row('Contenu principal', formatCount("{count, plural, one {# zone} other {# zones}} main/[role=main] — {length, plural, one {# caractère} other {# caractères}} de texte de body", {count:mains.length,length:m.bodyText.length}),
          'Une zone principale claire facilite la navigation humaine et l’analyse par les outils ; son absence n’est pas à elle seule une erreur Google.',
          mains.length === 1 ? 'Information' : 'À vérifier'),
        row('Structure éditoriale', formatCount("{count, plural, one {# titre} other {# titres}} H1–H6", {count:headings.length}),
          'Utiliser des titres descriptifs lorsque cela améliore la compréhension du contenu.', 'Information'),
      ]);
    }),
  definition('geo-agentic-readiness', 'Contrôles interactifs compréhensibles par les agents et technologies d’assistance', undefined,
    'Diagnostic des noms accessibles et des contrôles HTML. Les agents de navigateur peuvent exploiter le DOM, le rendu visuel et l’arbre d’accessibilité ; ce contrôle ne garantit pas leur réussite.', sources.aiGuide, m => {
      const labels = new Map(m.all('label').filter(n => attr(n, 'for')).map(n => [attr(n, 'for'), clean(text(n))]));
      const controls = m.nodes.filter(n => ['button', 'input', 'select', 'textarea'].includes(n.tagName) &&
        !(n.tagName === 'input' && (attr(n, 'type') || '').toLowerCase() === 'hidden'));
      const issues = [];
      for (const n of controls) {
        const labelled = clean(attr(n, 'aria-label') || (attr(n, 'aria-labelledby') ? 'aria-labelledby' : '') ||
          labels.get(attr(n, 'id')) || (n.parentNode?.tagName === 'label' ? text(n.parentNode) : '') ||
          (n.tagName === 'button' ? text(n) : '') || attr(n, 'value'));
        if (!labelled) issues.push(elementRow(n, `<${n.tagName}> sans nom accessible détectable`,
          'Ajouter un label, un texte de bouton ou une relation ARIA adaptée.', 'À vérifier'));
      }
      for (const n of m.nodes.filter(n => ['div', 'span'].includes(n.tagName) && attr(n, 'onclick') !== undefined)) {
        const role = (attr(n, 'role') || '').toLowerCase();
        if (!['button', 'link'].includes(role)) issues.push(elementRow(n, `<${n.tagName} onclick> sans rôle interactif explicite`,
          'Préférer un élément HTML interactif natif ou fournir une sémantique et une navigation clavier correctes.', 'À vérifier'));
      }
      return result(issues.length ? issues : [row('Contrôles interactifs', formatCount("{count, plural, one {# contrôle} other {# contrôles}} ; aucune anomalie simple de nom accessible détectée.", {count:controls.length}),
        'Compléter par un audit d’accessibilité pour les interactions complexes.', 'Information')]);
    }),
  definition('geo-bing-grounding-controls', 'Directives pouvant limiter Bing/Copilot et le grounding', undefined,
    'Diagnostic spécifique à Bing : noindex, nosnippet, noarchive et nocache peuvent limiter l’indexation, les citations ou la profondeur de grounding selon la documentation Bing.', sources.bing, (m, context) => {
      if (!context.response) return missing('En-têtes HTTP indisponibles pour le diagnostic Bing.');
      const dirs = directives(m, context.response.responseHeaders || []).filter(d => ['*', 'bingbot'].includes(d.agent));
      const relevant = dirs.filter(d => /\b(noindex|none|nosnippet|noarchive|nocache)\b/i.test(d.value));
      const elements = m.nodes.filter(n => attr(n, 'data-nosnippet') !== undefined);
      return result([
        ...(relevant.length ? relevant.map(d => row(`${d.origin} [${d.agent}]`, d.value,
          'Vérifier que cette restriction correspond à votre politique Bing/Copilot ; ne pas la retirer automatiquement.', 'À vérifier')) :
          [row('Directives Bing', 'Aucune directive noindex/nosnippet/noarchive/nocache applicable détectée.',
            'Aucune action nécessaire si cette politique correspond à votre objectif.', 'Information')]),
        ...(elements.length ? [{...row('geo-snippet-controls', 'data-nosnippet', '', 'Information'), sourceAudit:'geo-snippet-controls', relatedAuditId:'geo-snippet-controls', directive:'data-nosnippet', elementCount:elements.length}] : []),
      ]);
    }, 0, ['MainDocumentContent', 'URL', 'DevtoolsLog']),
  definition('geo-content-review', 'Qualité et valeur propre du contenu', undefined,
    'Revue manuelle : contenu non générique, expérience ou expertise utile, faits vérifiables, sources lorsque pertinentes et réponse claire au besoin. Aucun quota de mots, FAQ ou llms.txt n’est imposé.', sources.aiGuide,
    () => result([], null, {scoreDisplayMode: 'manual'})),
];

export {row, result, missing};
