import {Audit} from 'lighthouse';
import {nativeLlmsFile} from 'lighthouse-seo-geo-core/site-files.js';
import {table} from 'lighthouse-seo-geo-core';

const labels = {
  "HTTP_429": "Collecte limitée par le serveur (HTTP 429), contenu non vérifié",
  "OUTSIDE_ORIGIN": "Origine différente, non explorée",
  "REDIRECT_WITHOUT_LOCATION": "Redirection sans destination",
  "TOOL_SIZE_LIMIT": "Limite de taille de collecte dépassée",
  "HTML_OR_CHALLENGE": "Réponse HTML ou challenge au lieu du fichier attendu",
  "REDIRECT_LIMIT": "Limite de redirections dépassée",
  "TIMEOUT": "Délai de collecte dépassé",
  "NETWORK_DECODE_OR_DECOMPRESSION_ERROR": "Erreur réseau, de décodage ou de décompression",
  "MALFORMED_LINE": "Ligne sans directive interprétable",
  "EMPTY_USER_AGENT": "Groupe User-agent sans valeur",
  "SITEMAP_NOT_ABSOLUTE_HTTP_URL": "Déclaration Sitemap sans URL absolue HTTP(S)",
  "RULE_WITHOUT_USER_AGENT": "Règle sans groupe User-agent",
  "PATH_WITHOUT_LEADING_SLASH": "Chemin sans barre oblique initiale",
  "NOT_SUPPORTED_BY_GOOGLE": "Directive non prise en charge par Google dans robots.txt",
  "UNRECOGNIZED_FIELD": "Champ non reconnu par ce contrôle",
  "DTD_OR_ENTITY_UNSUPPORTED": "DTD ou entité non prise en charge par ce contrôle",
  "XML_NODE_TOO_LARGE": "Nœud XML (texte, commentaire, CDATA ou balise) trop long pour ce contrôle : analyse arrêtée",
  "INVALID_XML": "XML mal formé",
  "UNSUPPORTED_ROOT_OR_NAMESPACE": "Racine ou espace de noms non pris en charge",
  "TOO_MANY_ENTRIES": "Plus de 50 000 entrées (limite Google)",
  "GOOGLE_SIZE_LIMIT": "Plus de 50 Mo (52 428 800 octets) une fois décompressé (limite Google) ; lecture arrêtée à la limite",
  "EMPTY_SITEMAP": "Aucune entrée de sitemap détectée",
  "EXPECTED_ONE_LOC": "Une seule balise loc attendue par entrée",
  "LOC_NOT_ABSOLUTE_HTTP_URL": "URL loc non absolue ou non HTTP(S)",
  "LOC_HAS_FRAGMENT": "URL loc contenant un fragment",
  "DUPLICATE_LOC": "URL loc répétée dans ce fichier",
  "INVALID_LASTMOD_FORMAT": "Date lastmod invalide ou format non pris en charge",
  "LINK_NOT_HTTP_URL": "Destination du lien non HTTP(S)",
  "MISSING_LEADING_H1": "Titre H1 initial absent",
  "MULTIPLE_H1": "Plusieurs titres H1",
  "DUPLICATE_LLMS_LINK": "Destination répétée dans le fichier",
  "TOOL_CRAWL_LIMIT": "Limite de fichiers ou de profondeur atteinte",
  "TIME_BUDGET": "Budget de temps global de la collecte des sitemaps épuisé",
  "REQUEST_LIMIT": "Plafond de requêtes par audit atteint : fichier non tenté, non vérifié",
  "LOC_TOO_LONG": "URL loc de plus de 2 048 caractères",
  "LOC_OUTSIDE_SITEMAP_HOST": "URL hors de l’hôte du sitemap (hôte, protocole ou port différent)",
  "NOT_UTF8": "Encodage autre qu’UTF-8 (déclaration XML ou octets invalides)",
  "LASTMOD_IN_FUTURE": "Date lastmod dans le futur",
  "NESTED_SITEMAP_INDEX": "Index de sitemaps listé dans un autre index : imbrication non permise, enfants non suivis",
  "GOOGLE_IGNORES_CHANGEFREQ_PRIORITY": "Balises changefreq ou priority, ignorées par Google",
  "CROSS_SITE_ROBOTS_SITEMAP": "Sitemap d’un autre hôte déclaré dans robots.txt : accepté par Google, non vérifié par sécurité",
  "PAGE_LISTED_AS_VARIANT": "La page auditée figure sous une autre URL ; pour Google, c’est une URL distincte",
  "SCHEME": "protocole http/https",
  "WWW": "hôte avec ou sans www",
  "TRAILING_SLASH": "barre oblique finale"
};
const label = code => labels[code] ? `${labels[code]} [${code}]` : code;
// Nombres et pluriels selon la langue du rapport : 'fr-FR' est traduit en 'en-US'
// dans la version anglaise générée (séparateur de milliers : espace fine insécable
// en français, virgule en anglais ; 0 et 1 au singulier en français seulement).
const LOCALE = 'fr-FR';
const formatNumber = value => typeof value === 'number' ? value.toLocaleString(LOCALE) : value;
const pluralRules = new Intl.PluralRules(LOCALE);
const plural = (count, one, many) => `${formatNumber(count)} ${pluralRules.select(count) === 'one' ? one : many}`;
const withValue = (code, value) => value === undefined || value === '' ? label(code) : `${label(code)}: ${formatNumber(value)}`;
// Dépassements des limites Google : vrais constats, et non une limite de l'outil.
const GOOGLE_LIMIT_CODES = new Set(['GOOGLE_SIZE_LIMIT', 'TOO_MANY_ENTRIES', 'LOC_TOO_LONG', 'NOT_UTF8', 'NESTED_SITEMAP_INDEX']);
const INFORMATION_CODES = new Set(['GOOGLE_IGNORES_CHANGEFREQ_PRIORITY']);
const issuePriority = (inspection, code) => inspection.state === 'unknown' ? 'Non vérifié' :
  GOOGLE_LIMIT_CODES.has(code) ? 'Erreur' : INFORMATION_CODES.has(code) ? 'Information' : 'À vérifier';
const stateLabel = state => ({ok: 'Récupéré', absent: 'Absent', unknown: 'Non vérifié'}[state] || state);

const references = {
  robots: 'https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec',
  sitemap: 'https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap',
  llms: 'https://llmstxt.org/',
};
// Le texte « Attendu » suit la priorité : une Erreur est une non-conformité, une
// ligne « Non vérifié » relève d'une limite de l'outil.
const expectedFor = priority => priority === 'Erreur' ? 'Sitemap dans les limites Google ; tout dépassement est à corriger'
  : priority === 'Non vérifié' ? 'Fichier interprétable ; une limite de collecte de l’outil n’est pas une non-conformité du site'
  : 'Fichier interprétable, conforme au protocole';
const row = (element, observation, correction, priority = 'Information', source = references.sitemap) => ({
  element, observation, priority, correction, basis: 'Diagnostic de fichier', expected: expectedFor(priority),
  reference: {type: 'link', url: source, text: source === references.llms ? 'Proposition llms.txt' : 'Google Search Central'},
});
const SPLIT = 'Découper le sitemap en fichiers de 50 000 URL et 50 Mo non compressés au plus, regroupés dans un index de sitemaps.';
const corrections = {
  GOOGLE_SIZE_LIMIT: SPLIT,
  TOO_MANY_ENTRIES: SPLIT,
  LOC_TOO_LONG: 'Raccourcir l’URL à 2 048 caractères au plus, ou la retirer du sitemap.',
  NOT_UTF8: 'Enregistrer le fichier en UTF-8 et le déclarer ainsi dans l’en-tête XML.',
  NESTED_SITEMAP_INDEX: 'Lister directement les sitemaps d’URL dans un seul index : Google n’accepte pas un index dans un index.',
  GOOGLE_IGNORES_CHANGEFREQ_PRIORITY: 'Ces balises peuvent rester : Google les ignore, sans pénalité.',
};
const DEFAULT_CORRECTION = 'Utiliser des URL absolues sur l’hôte du sitemap et des dates exactes. Les extensions images/vidéo ne sont pas validées.';
const element = (url, line) => line ? `${url}:${line}` : url;
// Tableau borné : au plus MAX_EXAMPLES lignes par code de problème, suivies d'une
// ligne « et N autres » calculée sur les totaux exacts ; puis MAX_ROWS lignes au plus.
const MAX_EXAMPLES = 5, MAX_ROWS = 200;
function boundedRows(list, toRow, counts = {}) {
  const groups = new Map();
  for (const item of list) groups.set(item.code, [...(groups.get(item.code) || []), item]);
  const rows = [];
  for (const [code, group] of groups) {
    const shown = group.slice(0, MAX_EXAMPLES);
    rows.push(...shown.map(toRow));
    const extra = (counts[code] ?? group.length) - shown.length;
    if (extra > 0) rows.push({...toRow(shown[0]), observation: `${label(code)}: … et ${plural(extra, 'autre occurrence non listée', 'autres occurrences non listées')}`});
  }
  return rows;
}
// `keepLast` garde la dernière ligne (Périmètre) visible même quand le tableau est coupé.
function finish(items, keepLast = false) {
  if (items.length <= MAX_ROWS) return {score: null, details: table(items)};
  const shown = keepLast ? [...items.slice(0, MAX_ROWS - 1), items.at(-1)] : items.slice(0, MAX_ROWS);
  return {score: null, details: table(shown), warnings: [`Tableau limité à ${MAX_ROWS} lignes sur ${formatNumber(items.length)} ; ${plural(items.length - MAX_ROWS, 'ligne n’est pas affichée', 'lignes ne sont pas affichées')}, ni les totaux par code qu’elles portent.`]};
}
// Ligne de synthèse d'un fichier : jamais de segment vide (« Absent — — 0 entrées »).
function describeFile(file) {
  const p = file.inspection;
  if (file.state === 'absent') return `${stateLabel('absent')} — HTTP ${file.status}`;
  if (file.state === 'unknown') return [stateLabel('unknown'), file.status && `HTTP ${file.status}`, file.reason && !/^HTTP_/.test(file.reason) && label(file.reason)].filter(Boolean).join(' — ');
  if (p?.state !== 'parsed') return `${stateLabel(file.state)} — ${p?.state === 'invalid' ? 'XML non analysable' : 'format non vérifié'}`;
  const entries = p.entryCount ? plural(p.entryCount, 'entrée', 'entrées') : 'aucune entrée';
  return `${stateLabel(file.state)} — ${p.kind} — ${p.truncated ? 'lu en partie, ' : ''}${entries}`;
}
export class RobotsFile extends Audit {
  static get meta() { return {id: 'seo-robots-file', title: 'robots.txt : récupération et directives',
    description: 'Contrôle les lignes, groupes User-agent, chemins et déclarations Sitemap. Un fichier absent n’est pas une erreur SEO. ' +
      '[Documentation Google](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).',
    scoreDisplayMode: 'informative', requiredArtifacts: ['SeoGeoPage']}; }
  static audit({SeoGeoPage: {robots, files}}) {
    const items = [row(robots.url, [stateLabel(robots.state), robots.status && `HTTP ${robots.status}`, robots.reason && label(robots.reason)].filter(Boolean).join(' — '),
      'Distinguer fichier absent, accès impossible et règles déclarées. Vérifier les décisions par robot dans le contrôle dédié.',
      robots.state === 'unknown' ? 'Non vérifié' : 'Information', references.robots)];
    items.push(...boundedRows(files.robots.issues, issue => row(element('robots.txt', issue.line), withValue(issue.code, issue.value),
      'Corriger les directives mal formées. Google ignore notamment noindex, crawl-delay et host dans robots.txt.', 'À vérifier', references.robots)));
    for (const d of files.robots.declarations) items.push(row(`robots.txt:${d.line}`, d.value,
      'Déclarer une URL absolue de sitemap. Une déclaration inter-origine demande une vérification séparée.', d.url ? 'Information' : 'À vérifier', references.robots));
    const omitted = (files.robots.declarationCount ?? 0) - files.robots.declarations.length;
    if (omitted > 0) items.push(row('robots.txt', `… et ${plural(omitted, 'autre déclaration Sitemap non lue', 'autres déclarations Sitemap non lues')}`,
      'Seules les premières déclarations Sitemap sont suivies par ce contrôle ; regrouper les sitemaps dans un index.', 'Non vérifié', references.robots));
    return finish(items);
  }
}
export class SitemapFiles extends Audit {
  static get meta() { return {id: 'seo-sitemap-files', title: 'Sitemaps XML : découverte, structure et URL',
    description: 'Explore les Sitemap de robots.txt, /sitemap.xml et /sitemaps.xml, avec index et gzip. ' +
      'Limites Google appliquées : 50 000 entrées et 50 Mo non compressés par sitemap. ' +
      'Collecte bornée : 6 fichiers lus (2 en parallèle), 12 requêtes au plus, profondeur 1, même origine, 60 s au total ; les autres restent non vérifiés. ' +
      '[Documentation Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).',
    scoreDisplayMode: 'informative', requiredArtifacts: ['SeoGeoPage']}; }
  static audit({SeoGeoPage: {files}}) {
    const items = [], limits = files.limits;
    for (const file of files.sitemaps) {
      const p = file.inspection;
      const issue = file.state === 'unknown' || p?.state === 'unknown';
      items.push(row(file.url, describeFile(file),
        file.state === 'absent' ? 'Absent à cet emplacement ; un sitemap peut être déclaré ailleurs ou soumis dans Search Console.' :
          'Vérifier la structure et les URL listées ; les pages cibles ne sont pas visitées.', issue ? 'Non vérifié' : 'Information'));
      items.push(...boundedRows(p?.issues || [], item => row(element(file.url, item.line), withValue(item.code, item.value),
        corrections[item.code] || DEFAULT_CORRECTION, issuePriority(p, item.code)), p?.issueCounts));
      if (p?.kind === 'urlset' && p.pageListed) items.push(row(file.url, 'La page auditée figure dans ce fichier',
        'Conserver l’URL canonique exacte de la page dans le sitemap.'));
      if (p?.kind === 'sitemapindex' && p.state === 'parsed') items.push(row(file.url,
        `Index : ${plural(p.childCount, 'sitemap déclaré', 'sitemaps déclarés')}, ${plural(p.children.length, 'candidat retenu', 'candidats retenus')}`,
        'Les sitemaps enfants dont l’URL reprend le chemin de la page auditée sont lus en premier.'));
    }
    const presence = files.page;
    if (presence?.read && !presence.listedIn.length) {
      items.push(row('Page auditée', `Non trouvée dans ${plural(presence.urlsets, 'sitemap d’URL lu', 'sitemaps d’URL lus')} ` +
        `(${plural(presence.indexes, 'index lu', 'index lus')} ; ${plural(presence.known, 'fichier connu', 'fichiers connus')})`,
        'L’absence dans les fichiers lus ne prouve pas l’absence dans tous les sitemaps et n’empêche pas à elle seule l’indexation. ' +
        'Un fichier lu en partie (limite Google atteinte) laisse la question ouverte.',
        presence.read < presence.known || presence.partial ? 'Non vérifié' : 'Information'));
      if (presence.variant) items.push(row(`${presence.variant.file}:${presence.variant.line}`,
        `${label('PAGE_LISTED_AS_VARIANT')}: ${presence.variant.value} — ${presence.variant.differences.map(label).join(', ')}`,
        'Lister l’URL exacte de la page : une variante de protocole, d’hôte www ou de barre oblique finale est une autre URL pour Google.', 'À vérifier'));
    }
    items.push(...boundedRows(files.skipped.map(skipped => ({...skipped, code: skipped.reason})), skipped => row(skipped.url, label(skipped.reason),
      skipped.reason === 'CROSS_SITE_ROBOTS_SITEMAP'
        ? 'Google accepte cette soumission entre sites. Le contrôle ne télécharge jamais un autre hôte : vérifier ce sitemap dans Search Console.'
        : 'Vérifier ce fichier séparément : le contrôle ne couvre que la collecte bornée sur la même origine.', 'Non vérifié')));
    items.push(row('Périmètre', 'XML urlset/sitemapindex ; pas de crawl des URL de contenu',
      `Limites Google appliquées : 50 000 entrées et 50 Mo non compressés par sitemap ; au plus ${limits.requests} requêtes et ${limits.files} fichiers lus par audit, même origine uniquement.`));
    return finish(items, true);
  }
}
export class LlmsFile extends Audit {
  static get meta() { return {id: 'geo-llms-file', title: 'llms.txt : diagnostic facultatif',
    description: 'Analyse complémentaire de /llms.txt : destinations résolues, répétitions et structure Markdown non couverte par Lighthouse. Absence sans pénalité. ' +
      'Ce fichier n’est pas une exigence de Google Search ni une garantie de citation IA. ' +
      '[Proposition llms.txt](https://llmstxt.org/) · [Google](https://developers.google.com/search/docs/appearance/ai-features).',
    scoreDisplayMode: 'informative', requiredArtifacts: ['URL', 'LlmsTxt']}; }
  static audit({URL, LlmsTxt}) {
    const llms = nativeLlmsFile(URL.finalDisplayedUrl, LlmsTxt);
    const items = [row(llms.url, llms.state === 'absent' ? 'Absent — fichier facultatif' : `${stateLabel(llms.state)} — ${label(llms.reason) || ''}`,
      'La recherche est limitée à /llms.txt ; les fichiers de sous-répertoires ne sont pas découverts automatiquement.',
      llms.state === 'unknown' ? 'Non vérifié' : 'Information', references.llms)];
    if (llms.inspection) {
      // Native llms-txt already reports missing H1, missing links and short content.
      // Report leading-heading placement only if an actual H1 was recognized by both.
      const nativeHasH1 = /^[^\S\r\n]*#[^\S\r\n]+.+/m.test(LlmsTxt.content);
      const issues = llms.inspection.issues.filter(issue => issue.code !== 'MISSING_LEADING_H1' ||
        (nativeHasH1 && llms.inspection.h1Count > 0));
      const destinations = [...new Set(llms.inspection.links.map(link => link.url).filter(Boolean))];
      if (destinations.length) items.push(row('Destinations résolues (échantillon)', destinations.slice(0, 10).join(' | '),
        'Les destinations sont résolues sans requête réseau ; les liens ne sont pas visités.', 'Information', references.llms));
      items.push(...boundedRows(issues, issue => row('llms.txt', withValue(issue.code, issue.value),
        'Vérifier la structure et les destinations ; la présence d’un H1, de liens et la longueur relèvent de llms-txt natif.', 'À vérifier', references.llms)));
    }
    return finish(items.map(item => ({...item, expected: 'Diagnostic facultatif complémentaire, sans vérification des destinations distantes.'})));
  }
}
