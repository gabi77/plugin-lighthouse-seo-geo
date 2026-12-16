import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {SaxesParser} from 'saxes';
import {marked} from 'marked';
import {userAgent} from './user-agent.js';

const MiB = 1024 * 1024;
// https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
// 50 Mo = 52 428 800 octets NON compressés ; avec gzip, la limite porte sur la taille décompressée.
export const GOOGLE_SITEMAP_LIMITS = Object.freeze({entries: 50000, bytes: 50 * MiB, locLength: 2048});
// Limites injectables (tests) : chaque fonction de collecte accepte {limits}.
export const FILE_LIMITS = Object.freeze({
  sitemapBytes: GOOGLE_SITEMAP_LIMITS.bytes, // octets décompressés lus par sitemap : limite Google
  transferBytes: GOOGLE_SITEMAP_LIMITS.bytes, // octets reçus (compressés) par sitemap : borne de l'outil
  entries: GOOGLE_SITEMAP_LIMITS.entries,
  textBytes: 2 * MiB, // llms.txt : hors règle des sitemaps
  // Budget global de la collecte des sitemaps. 50 Mo à 20 Mbit/s ≈ 21 s : 60 s
  // permettent de lire un fichier maximal et plusieurs fichiers courants (souvent
  // gzip, 5 à 10 fois plus petits), sans rallonger indéfiniment l'audit.
  budgetMs: 60000,
  // Délai d'inactivité par requête : pas d'en-têtes ni d'octets pendant 15 s.
  requestTimeoutMs: 15000,
  files: 6, depth: 1, redirects: 5,
  // Plafond de requêtes par audit : toute requête compte (404, erreurs, chaque
  // redirection, llms.txt). Sans lui, 3 000 lignes Sitemap: mortes donnaient 3 002
  // requêtes ; seul le budget de temps les bornait.
  requests: 12,
  robotsDeclarations: 50, // déclarations Sitemap: lues dans robots.txt ; les suivantes sont seulement comptées
  concurrency: 2, // fichiers lus en parallèle ; 2 × 3 audits par conteneur reste raisonnable
  childCandidates: 50, // URL enfants d'un index gardées comme candidates (les 404 ne consomment pas de quota)
  locLength: GOOGLE_SITEMAP_LIMITS.locLength,
  examplesPerCode: 5, // exemples conservés par code de problème ; les autres sont seulement comptés
  // Caractères qu'un nœud XML en cours (texte, commentaire, CDATA, nom, attributs)
  // peut occuper dans les tampons du parseur. saxes accumule un nœud entier avant de
  // l'émettre : sans ce plafond, un commentaire de 50 Mo restait 50 Mo en mémoire.
  nodeChars: 256 * 1024,
  // URL d'un urlset gardées pour le crawl (--crawl), réparties sur tout le fichier.
  sampleUrls: 64,
});
const absoluteHttp = value => {
  try { const u = new URL(value); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : null; }
  catch { return null; }
};
// HTTP requests do not transmit fragments. Keep declaration URLs unchanged
// in reports; use a fragment-free key only for request scheduling.
const requestKey = value => { const url=new URL(value); url.hash=''; return url.href; };
const looksLikeHtml = (text, contentType) => /text\/html/i.test(contentType || '') || /^\s*<(?:!doctype\s+html|html)\b/i.test(text);

// Suit au plus `redirects` redirections, sur la même origine et sans identifiants.
// Renvoie {url, response} pour un 200, sinon le résultat final (corps annulé).
// `requests` ({used, max}) est partagé par toute la collecte : chaque appel au
// fetcher, redirection comprise, le décrémente avant d'être émis.
async function openFile(requestedUrl, origin, fetcher, limits, signal, accept, onResponse = () => {}, requests) {
  let url = absoluteHttp(requestedUrl);
  if (!url || new URL(url).origin !== origin) return {url: requestedUrl, state: 'unknown', reason: 'OUTSIDE_ORIGIN'};
  url = requestKey(url);
  const visited = new Set();
  for (let hop = 0; hop <= limits.redirects; hop++) {
    if (visited.has(url)) return {url, state: 'unknown', reason: 'REDIRECT_LIMIT'};
    visited.add(url);
    if (requests) { if (requests.used >= requests.max) return {url, state: 'unknown', reason: 'REQUEST_LIMIT'}; requests.used++; }
    const response = await untilAbort(fetcher(url, {redirect: 'manual', signal, headers: {'User-Agent': userAgent('site-files'), Accept: accept}}), signal);
    onResponse();
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location) return {url, state: 'unknown', reason: 'REDIRECT_WITHOUT_LOCATION'};
      const next = new URL(location, url);
      if (next.origin !== origin || next.username || next.password) return {url, state: 'unknown', reason: 'OUTSIDE_ORIGIN'};
      url = requestKey(next.href); continue;
    }
    if ([404, 410].includes(response.status)) { await response.body?.cancel(); return {url, state: 'absent', status: response.status}; }
    if (response.status !== 200) { await response.body?.cancel(); return {url, state: 'unknown', status: response.status, reason: `HTTP_${response.status}`}; }
    return {url, response};
  }
  return {url, state: 'unknown', reason: 'REDIRECT_LIMIT'};
}
const failure = (url, error, budget) => ({url, state: 'unknown',
  reason: budget?.aborted ? 'TIME_BUDGET' : error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'});

// Une promesse qui échoue dès que le signal est levé, même si le fetcher l'ignore.
function untilAbort(promise, signal) {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, {once: true});
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
// Délai d'inactivité réarmé à chaque octet reçu, combiné au budget global.
function inactivity(ms, budget) {
  const controller = new AbortController(); let timer;
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(new DOMException('inactivité', 'TimeoutError')), ms); };
  arm();
  return {signal: budget ? AbortSignal.any([budget, controller.signal]) : controller.signal, arm, stop: () => clearTimeout(timer)};
}

// Petits fichiers texte (llms.txt) : lecture bornée en mémoire.
export async function fetchSiteFile(requestedUrl, origin, fetcher = fetch, {limits = FILE_LIMITS, requests} = {}) {
  let url = requestedUrl;
  try {
    const opened = await openFile(requestedUrl, origin, fetcher, limits, AbortSignal.timeout(limits.requestTimeoutMs),
      'application/xml,text/plain,text/markdown,*/*;q=0.1', undefined, requests);
    url = opened.url;
    if (!opened.response) return opened;
    const {response} = opened;
    const chunks = []; let size = 0;
    for await (const chunk of response.body || []) {
      size += chunk.byteLength;
      if (size > limits.textBytes) return {url, state: 'unknown', reason: 'TOOL_SIZE_LIMIT'};
      chunks.push(chunk);
    }
    let bytes = Buffer.concat(chunks);
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes, {maxOutputLength: limits.textBytes});
    const body = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    const contentType = response.headers.get('content-type') || '';
    if (looksLikeHtml(body, contentType)) return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE'};
    return {url, state: 'ok', status: 200, body, bytes: bytes.length, contentType};
  } catch (error) { return failure(url, error); }
}

// Octets décompressés d'une réponse, au fil de l'eau. Le gzip est reconnu à sa
// signature (fichier .xml.gz) ; un Content-Encoding est déjà décodé par fetch.
// Deux bornes distinctes : octets reçus (transferBytes, gzip seulement) et octets
// décompressés (vérifiés par l'appelant contre sitemapBytes).
// Le lecteur du corps reste entre nos mains : state.cancel() l'annule même pendant
// une lecture en attente (serveur qui cale), ce qui ferme la connexion aussitôt.
// Un itérateur de flux, lui, attendrait la fin de la lecture en cours avant d'annuler.
async function decompressedChunks(body, limits, state, watch) {
  const reader = body?.getReader();
  state.cancel = reason => { reader?.cancel(reason).catch(() => {}); };
  const source = {next: async () => {
    if (!reader) return {done: true};
    const r = await untilAbort(reader.read(), watch.signal); watch.arm(); return r;
  }};
  const head = []; let headBytes = 0;
  while (headBytes < 2) {
    const {value, done} = await source.next();
    if (done) break;
    head.push(value); headBytes += value.byteLength;
  }
  const first = Buffer.concat(head);
  state.gzip = first[0] === 0x1f && first[1] === 0x8b;
  state.transfer = first.byteLength;
  const received = (async function* () {
    try {
      if (first.byteLength) yield first;
      for (let r = await source.next(); !r.done; r = await source.next()) {
        state.transfer += r.value.byteLength;
        if (state.gzip && state.transfer > limits.transferBytes) throw Object.assign(new Error('transfer limit'), {name: 'TransferLimit'});
        yield r.value;
      }
    } finally { state.cancel(); } // sans attendre : une lecture bloquée ne doit pas bloquer l'arrêt
  })();
  if (state.gzip && state.transfer > limits.transferBytes) throw Object.assign(new Error('transfer limit'), {name: 'TransferLimit'});
  return state.gzip ? ReadableStream.from(received).pipeThrough(new DecompressionStream('gzip')) : received;
}

// Sitemap lu en flux : le parseur reçoit chaque morceau décodé, rien n'est concaténé.
// `read` indique qu'un corps 200 a été lu : seuls ces fichiers consomment le quota.
export async function fetchSitemap(requestedUrl, origin, fetcher = fetch, {pageUrl, limits = FILE_LIMITS, depth = 0, budget, now, requests} = {}) {
  let url = requestedUrl;
  const state = {};
  const watch = inactivity(limits.requestTimeoutMs, budget);
  try {
    const opened = await openFile(requestedUrl, origin, fetcher, limits, watch.signal,
      'application/xml,text/xml,application/gzip,*/*;q=0.1', watch.arm, requests);
    url = opened.url;
    if (!opened.response) return opened;
    const {response} = opened;
    const contentType = response.headers.get('content-type') || '';
    if (looksLikeHtml('', contentType)) { await response.body?.cancel(); return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE'}; }
    state.read = true;
    const inspector = createSitemapInspector({pageUrl, sitemapUrl: url, limits, depth, now});
    const utf8 = new TextDecoder('utf-8', {fatal: true});
    let bytes = 0, head = '', sniffed = false, overLimit = false, invalidUtf8 = false;
    // Google exige l'UTF-8 : une séquence invalide est un constat, pas une erreur réseau.
    const decode = (chunk, options) => { try { return utf8.decode(chunk, options); } catch { invalidUtf8 = true; return ''; } };
    const feed = text => {
      if (sniffed) return inspector.write(text);
      head += text;
      if (head.length < 256) return;
      sniffed = true;
      if (!looksLikeHtml(head, '')) inspector.write(head);
    };
    for await (const chunk of await decompressedChunks(response.body, limits, state, watch)) {
      const room = limits.sitemapBytes - bytes;
      bytes += chunk.byteLength;
      // Le morceau qui franchit la limite est analysé jusqu'à elle, jamais au-delà.
      if (bytes > limits.sitemapBytes) { overLimit = true; feed(decode(chunk.subarray(0, room), {stream: true})); break; }
      feed(decode(chunk, {stream: true}));
      if (invalidUtf8 || (sniffed && looksLikeHtml(head, ''))) break;
      if (inspector.stopped) break;
    }
    // À la limite, un caractère UTF-8 coupé n'est pas vidé du décodeur : il est ignoré.
    if (!overLimit && !inspector.stopped && !invalidUtf8) feed(decode());
    if (!sniffed) { sniffed = true; if (!looksLikeHtml(head, '')) inspector.write(head); }
    if (looksLikeHtml(head, '')) return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE', read: true};
    const inspection = invalidUtf8 ? inspector.invalidEncoding() :
      overLimit ? inspector.truncate('GOOGLE_SIZE_LIMIT', limits.sitemapBytes) : inspector.end();
    return {url, state: 'ok', status: 200, bytes: Math.min(bytes, limits.sitemapBytes), transferBytes: state.transfer, gzip: state.gzip,
      contentType, inspection, read: true};
  } catch (error) {
    if (error.name === 'TransferLimit') return {url, state: 'unknown', reason: 'TOOL_SIZE_LIMIT', gzip: true, read: true};
    return {...failure(url, error, budget), ...(state.read ? {read: true} : {})};
  } finally {
    // Tout arrêt (limite, HTML, analyse stoppée, erreur, délai) annule le corps : la
    // socket est libérée sans attendre la fin d'une lecture bloquée.
    watch.stop(); state.cancel?.(new Error('lecture arrêtée'));
  }
}

// Au plus `maxDeclarations` déclarations Sitemap: gardées ; `declarationCount` les compte toutes.
export function inspectRobots(body, {maxDeclarations = FILE_LIMITS.robotsDeclarations} = {}) {
  const declarations = [], issues = [];
  let group = false, declarationCount = 0;
  for (const [i, raw] of body.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const match = line.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!match) { issues.push({line: i + 1, code: 'MALFORMED_LINE', value: line}); continue; }
    const key = match[1].toLowerCase(), value = match[2].trim();
    if (key === 'user-agent') { group = !!value; if (!value) issues.push({line: i + 1, code: 'EMPTY_USER_AGENT', value}); }
    else if (key === 'license') continue; // Extension metadata; never an access rule.
    else if (key === 'sitemap') {
      if (++declarationCount <= maxDeclarations) declarations.push({line: i + 1, value, url: absoluteHttp(value)});
      if (!absoluteHttp(value)) issues.push({line: i + 1, code: 'SITEMAP_NOT_ABSOLUTE_HTTP_URL', value});
    } else if (['allow', 'disallow'].includes(key)) {
      if (!group) issues.push({line: i + 1, code: 'RULE_WITHOUT_USER_AGENT', value: line});
      if (value && !value.startsWith('/')) issues.push({line: i + 1, code: 'PATH_WITHOUT_LEADING_SLASH', value});
    } else issues.push({line: i + 1, code: ['noindex', 'crawl-delay', 'host'].includes(key) ? 'NOT_SUPPORTED_BY_GOOGLE' : 'UNRECOGNIZED_FIELD', value: line});
  }
  return {declarations, declarationCount, issues};
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return false;
  const [year, month, day] = value.slice(0,10).split('-').map(Number);
  const days = [31, year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28, 31,30,31,30,31,31,30,31,30,31];
  return month >= 1 && month <= 12 && day >= 1 && day <= days[month-1] && Number.isFinite(Date.parse(value));
}

const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

// Forme canonique d'une URL pour comparer la page auditée aux <loc>. Le parseur
// WHATWG met déjà l'hôte en minuscules, retire le port par défaut et encode les
// caractères non ASCII ; on normalise en plus l'encodage percent (RFC 3986
// §6.2.2 : hexadécimal en majuscules, caractères non réservés décodés) et on
// retire le fragment. Choix explicites : la barre oblique finale est conservée
// (/a et /a/ sont deux URL pour Google ; seule la racine est équivalente), et
// http/https ou www/sans-www ne sont jamais fusionnés.
export function normalizeUrl(value) {
  const url = new URL(value);
  url.hash = '';
  const percent = part => part.replace(/%([0-9a-f]{2})/gi, (match, hex) => {
    const char = String.fromCharCode(parseInt(hex, 16));
    return /[A-Za-z0-9\-._~]/.test(char) ? char : '%' + hex.toUpperCase();
  });
  url.pathname = percent(url.pathname);
  if (url.search) url.search = percent(url.search);
  return url.href;
}
// Variantes de la page que Google considère comme d'autres URL : signalées à part.
function pageVariants(pageUrl) {
  const variants = new Map();
  for (const scheme of [false, true]) for (const www of [false, true]) for (const slash of [false, true]) {
    if (!scheme && !www && !slash) continue;
    const url = new URL(normalizeUrl(pageUrl));
    if (scheme) url.protocol = url.protocol === 'https:' ? 'http:' : 'https:';
    if (www) url.hostname = url.hostname.startsWith('www.') ? url.hostname.slice(4) : 'www.' + url.hostname;
    if (slash) { if (url.pathname === '/') continue; url.pathname = url.pathname.endsWith('/') ? url.pathname.slice(0, -1) : url.pathname + '/'; }
    variants.set(normalizeUrl(url.href), [scheme && 'SCHEME', www && 'WWW', slash && 'TRAILING_SLASH'].filter(Boolean));
  }
  return variants;
}
const STOP_TOKENS = new Set(['sitemap', 'sitemaps', 'xml', 'gz', 'index', 'www', 'html', 'php']);
const tokens = path => path.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t => t.length >= 2 && !STOP_TOKENS.has(t));
// Priorité d'un sitemap enfant : nombre de segments du chemin de la page présents
// dans le chemin du sitemap (/blog/article → sitemap-blog.xml : 1). À score égal,
// l'ordre du fichier index est conservé.
export function childPriority(childUrl, pageUrl) {
  let pagePath;
  try { pagePath = decodeURIComponent(new URL(pageUrl).pathname); } catch { pagePath = new URL(pageUrl).pathname; }
  const page = new Set(tokens(pagePath));
  return tokens(new URL(childUrl).pathname).filter(t => page.has(t)).length;
}
// Texte gardé par l'inspecteur pour une balise loc/lastmod. Cela ne borne pas le
// tampon interne de saxes : c'est le rôle de limits.nodeChars (voir write()).
const MAX_CAPTURE = 4096;
const PIECE = 64 * 1024; // le parseur reçoit au plus PIECE caractères entre deux contrôles
const shown = value => typeof value === 'string' && value.length > 300 ? value.slice(0, 300) + '…' : value;
// Ensemble d'empreintes de 64 bits à adressage ouvert, de taille fixe : 1 Mo pour
// 50 000 entrées (taux de remplissage < 0,4), au lieu de 3 à 4 Mo pour un Set de
// chaînes. Collision entre deux URL distinctes : probabilité ≈ 7·10⁻¹¹ à 50 000 entrées.
function fingerprintSet(capacity) {
  let slots = 1; while (slots < capacity * 2.5) slots *= 2;
  const table = new Uint32Array(slots * 2), mask = slots - 1;
  let size = 0;
  return {
    get size() { return size; },
    // Renvoie true si l'URL était déjà présente ; sinon l'ajoute tant qu'il reste de la place.
    seen(url) {
      const digest = createHash('sha1').update(url).digest();
      const hi = digest.readUInt32LE(0), lo = digest.readUInt32LE(4) || 1; // 0 marque une case vide
      for (let i = hi & mask; ; i = (i + 1) & mask) {
        if (table[i * 2 + 1] === 0) { if (size < capacity) { table[i * 2] = hi; table[i * 2 + 1] = lo; size++; } return false; }
        if (table[i * 2] === hi && table[i * 2 + 1] === lo) return true;
      }
    },
  };
}

// Analyse incrémentale : chaque entrée est vérifiée puis oubliée. On ne garde que
// des compteurs, des empreintes bornées, des exemples bornés par code et le
// résultat de la recherche de la page auditée.
// `depth` > 0 : fichier listé par un index (un index n'y est pas permis).
// `now` : horloge injectable pour le contrôle des dates futures.
export function createSitemapInspector({pageUrl, sitemapUrl, limits = FILE_LIMITS, depth: fileDepth = 0, now = Date.now()} = {}) {
  const parser = new SaxesParser({xmlns: true});
  const examples = [], issueCounts = {}, children = [];
  // Échantillon systématique : une URL sur `stride` ; quand il déborde, on garde une
  // URL sur deux et le pas double. Mémoire fixe, couverture du début à la fin.
  let sample = [], stride = 1, urlIndex = 0;
  let seen; // alloué à la première URL valide
  const target = pageUrl && normalizeUrl(pageUrl), variants = pageUrl ? pageVariants(pageUrl) : new Map();
  const sitemapOrigin = sitemapUrl && new URL(sitemapUrl).origin;
  let root, current, capture, content = '', contentLength = 0, error, depth = 0, entryCount = 0, childCount = 0, ignoredTags = 0;
  let pageListed = false, pageVariant, verdict, nested = false, overEntries = false;
  const pageLastmod=[];let pageLastmodLimited=false;
  // Garde les `childCandidates` meilleurs enfants (score décroissant, puis ordre du fichier).
  const keepChild = url => {
    const candidate = {url, score: pageUrl ? childPriority(url, pageUrl) : 0, order: childCount++};
    const worst = children.at(-1);
    if (children.length >= limits.childCandidates && candidate.score <= worst.score) return;
    children.push(candidate);
    children.sort((a, b) => b.score - a.score || a.order - b.order);
    if (children.length > limits.childCandidates) children.pop();
  };
  const self = {stopped: false};
  const issue = (code, data = {}) => {
    issueCounts[code] = (issueCounts[code] || 0) + 1;
    if (issueCounts[code] <= limits.examplesPerCode) examples.push({code, ...data, value: shown(data.value)});
  };
  const stop = result => { verdict = result; self.stopped = true; };
  const unknown = (code, value) => ({kind: root?.local || 'unknown', state: 'unknown', issues: [{code, ...(value === undefined ? {} : {value})}],
    issueCounts: {[code]: 1}, entryCount: 0});
  const checkEntry = entry => {
    entryCount++;
    if (entry.locs !== 1) issue('EXPECTED_ONE_LOC', {line: entry.line, value: entry.locs});
    const raw = entry.loc, url = absoluteHttp(raw);
    if (entry.locLength > limits.locLength) issue('LOC_TOO_LONG', {line: entry.line, value: raw, length: entry.locLength});
    if (entry.ignored) ignoredTags++;
    if (!url) issue('LOC_NOT_ABSOLUTE_HTTP_URL', {line: entry.line, value: raw});
    else {
      if (new URL(url).hash) issue('LOC_HAS_FRAGMENT', {line: entry.line, value: url});
      if (sitemapOrigin && new URL(url).origin !== sitemapOrigin) issue('LOC_OUTSIDE_SITEMAP_HOST', {line: entry.line, value: url});
      seen ??= fingerprintSet(limits.entries);
      if (seen.seen(url)) issue('DUPLICATE_LOC', {line: entry.line, value: url});
      if (root.local === 'urlset' && urlIndex++ % stride === 0 && sample.push(url) > limits.sampleUrls) {
        sample = sample.filter((_, i) => i % 2 === 0); stride *= 2;
      }
      if (root.local === 'urlset' && target) {
        const normalized = normalizeUrl(url);
        if (normalized === target) {
          pageListed = true;
          if(entry.locs===1 && url===target && entry.lastmod!==undefined && validDate(entry.lastmod)){
            if(pageLastmod.length<20)pageLastmod.push(entry.lastmod);else pageLastmodLimited=true;
          }
        }
        else if (!pageVariant && variants.has(normalized)) pageVariant = {value: url, line: entry.line, differences: variants.get(normalized)};
      }
      // Index : seules les meilleures candidates sont gardées ; toutes sont comptées.
      if (root.local === 'sitemapindex' && !nested) keepChild(url);
    }
    if (entry.lastmod !== undefined && !validDate(entry.lastmod)) issue('INVALID_LASTMOD_FORMAT', {line: entry.line, value: entry.lastmod});
    // Tolérance de 24 h : une date seule vaut minuit UTC, et les fuseaux vont jusqu'à +14 h.
    else if (entry.lastmod !== undefined && Date.parse(entry.lastmod) > now + 24 * 3600 * 1000) issue('LASTMOD_IN_FUTURE', {line: entry.line, value: entry.lastmod});
    // Au-delà de la limite Google, le constat TOO_MANY_ENTRIES est acquis : la suite
    // n'est ni analysée ni téléchargée. 50 Mo d'entrées minimales (≈ 1,3 million)
    // coûtaient sinon plusieurs secondes de CPU.
    if (entryCount > limits.entries) { overEntries = true; self.stopped = true; }
  };
  parser.on('error', e => { error ??= e.message; });
  parser.on('doctype', () => stop(unknown('DTD_OR_ENTITY_UNSUPPORTED')));
  parser.on('xmldecl', decl => {
    if (decl.encoding && !/^utf-?8$/i.test(decl.encoding)) issue('NOT_UTF8', {value: decl.encoding});
  });
  parser.on('opentag', node => {
    if (self.stopped) return;
    depth++;
    if (depth === 1) {
      root = node;
      if (!['urlset', 'sitemapindex'].includes(node.local) || node.uri !== SITEMAP_NS) return stop(unknown('UNSUPPORTED_ROOT_OR_NAMESPACE', node.name));
      // Google n'accepte pas d'index dans un index : ses enfants ne sont pas suivis.
      if (node.local === 'sitemapindex' && fileDepth > 0) nested = true;
    }
    const expected = root.local === 'urlset' ? 'url' : 'sitemap';
    if (depth === 2 && node.local === expected && node.uri === SITEMAP_NS) current = {locs: 0, loc: undefined, line: parser.line};
    if (depth === 3 && current && node.uri === SITEMAP_NS && ['loc', 'lastmod'].includes(node.local)) { capture = node.local; content = ''; contentLength = 0; }
    // Google ignore changefreq et priority : simple information.
    if (depth === 3 && current && node.uri === SITEMAP_NS && ['changefreq', 'priority'].includes(node.local)) current.ignored = true;
  });
  const text = value => {
    if (!capture || depth !== 3) return;
    contentLength += value.length;
    if (content.length < MAX_CAPTURE) content += value.slice(0, MAX_CAPTURE - content.length);
  };
  parser.on('text', text);
  parser.on('cdata', text);
  parser.on('closetag', node => {
    if (self.stopped) return;
    if (depth === 3 && capture === node.local) {
      if (capture === 'loc') {
        current.locs++;
        if (current.loc === undefined) { current.loc = content.trim(); current.locLength = contentLength - (content.length - current.loc.length); }
      } else current.lastmod = content.trim();
      capture = null;
    }
    if (depth === 2 && current) { checkEntry(current); current = null; }
    depth--;
  });
  const result = truncated => {
    if (verdict) return verdict;
    if (error) return {kind: 'unknown', state: 'invalid', issues: [{code: 'INVALID_XML', value: error}], issueCounts: {INVALID_XML: 1}, entryCount: 0};
    if (!root) return unknown('UNSUPPORTED_ROOT_OR_NAMESPACE');
    if (entryCount > limits.entries) issue('TOO_MANY_ENTRIES', {value: entryCount});
    if (!entryCount && !truncated) issue('EMPTY_SITEMAP');
    if (nested) issue('NESTED_SITEMAP_INDEX', {value: entryCount});
    if (ignoredTags) issue('GOOGLE_IGNORES_CHANGEFREQ_PRIORITY', {value: ignoredTags});
    return {kind: root.local, state: 'parsed', entryCount, issues: examples, issueCounts, pageListed, ...(pageVariant ? {pageVariant} : {}),
      ...(root.local === 'sitemapindex' ? {children: children.map(c => c.url), childCount} : {sample,pageLastmod,pageLastmodLimited}), ...(truncated ? {truncated: true} : {})};
  };
  // Octets non UTF-8 : la suite du fichier n'est pas interprétable.
  self.invalidEncoding = () => ({kind: root?.local || 'unknown', state: 'invalid', entryCount,
    issues: [{code: 'NOT_UTF8'}], issueCounts: {NOT_UTF8: 1}});
  // Taille du nœud en cours dans les tampons de saxes 6 (champs internes : text,
  // name, piTarget, entity, attribList). Un test casse si une version les renomme.
  const pending = () => (parser.text?.length ?? 0) + (parser.name?.length ?? 0) + (parser.piTarget?.length ?? 0) + (parser.entity?.length ?? 0) +
    (parser.attribList ?? []).reduce((sum, a) => sum + (a.name?.length ?? 0) + (a.value?.length ?? 0), 0);
  let tail = '';
  self.write = chunk => {
    for (let i = 0; i < chunk.length && !self.stopped && !error; i += PIECE) {
      const piece = chunk.slice(i, i + PIECE);
      // Un DOCTYPE est refusé dès son ouverture : ni lu jusqu'au bout, ni confondu
      // avec une racine inconnue quand la limite de taille le coupe.
      if (!root) {
        if ((tail + piece).includes('<!DOCTYPE')) { stop(unknown('DTD_OR_ENTITY_UNSUPPORTED')); break; }
        tail = piece.slice(-8);
      }
      try { parser.write(piece); } catch (e) { error ??= e.message; }
      if (error) self.stopped = true;
      else if (!self.stopped && pending() > limits.nodeChars) stop(unknown('XML_NODE_TOO_LARGE', limits.nodeChars));
    }
  };
  self.end = () => {
    if (!self.stopped && !error) try { parser.close(); } catch (e) { error ??= e.message; }
    return result(overEntries);
  };
  // Lecture interrompue à la limite Google : le constat porte sur la partie lue.
  self.truncate = (code, value) => { const r = result(true); if (r.state === 'parsed') { issue(code, {value}); } return r; };
  return self;
}

export function inspectSitemap(body, pageUrl, options = {}) {
  const inspector = createSitemapInspector({pageUrl, ...options});
  inspector.write(body);
  return inspector.end();
}

export function inspectLlms(body, url) {
  const tokens = marked.lexer(body.replace(/^\uFEFF/, ''));
  const headings = tokens.filter(t => t.type === 'heading');
  const first = tokens.find(t => t.type !== 'space');
  const links = []; const issues = []; const destinations = new Set();
  marked.walkTokens(tokens, t => {
    if (t.type === 'link') {
      let resolved;
      try { resolved = absoluteHttp(new URL(t.href, url).href); } catch { /* invalid URL */ }
      links.push({text: t.text, target: t.href, url: resolved});
      if (!resolved) issues.push({code: 'LINK_NOT_HTTP_URL', value: t.href});
      else if (destinations.has(resolved)) issues.push({code: 'DUPLICATE_LLMS_LINK', value: resolved});
      else destinations.add(resolved);
    }
  });
  if (first?.type !== 'heading' || first.depth !== 1 || !first.text.trim()) issues.push({code: 'MISSING_LEADING_H1'});
  if (headings.filter(t => t.depth === 1).length > 1) issues.push({code: 'MULTIPLE_H1'});
  return {title: first?.type === 'heading' ? first.text : '', headings: headings.length, h1Count: headings.filter(t => t.depth === 1).length, links, issues};
}

export function nativeLlmsFile(pageUrl, artifact) {
  const url = new URL('/llms.txt', pageUrl).href;
  const {status, content, headers, errorMessage} = artifact || {};
  if (errorMessage) return {url, state: 'unknown', reason: 'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  if (status === 404 || status === 410) return {url, state: 'absent'};
  if (status !== 200 || typeof content !== 'string') return {url, state: 'unknown', reason: status ? `HTTP_${status}` : 'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  if (Buffer.byteLength(content) > FILE_LIMITS.textBytes) return {url, state: 'unknown', reason: 'TOOL_SIZE_LIMIT'};
  const mime = Object.entries(headers || {}).find(([name]) => name.toLowerCase() === 'content-type')?.[1];
  // Lighthouse 13.8 distinguishes mislabeled Markdown from actual HTML responses.
  const startsWithDocument = /^\s*<(?:!doctype\s+html|html)\b/i.test(content);
  const startsWithHtmlTag = /^\s*<(?:!doctype|html|head|body|meta|title|script|style|link)\b/i.test(content);
  if (startsWithDocument || (/html/i.test(mime || '') && startsWithHtmlTag)) return {url, state: 'unknown', reason: 'HTML_OR_CHALLENGE'};
  return {url, state: 'ok', inspection: inspectLlms(content, url)};
}

// Présence de la page auditée sur l'ensemble de la collecte : « non trouvée dans
// N fichiers lus sur M connus », M comptant aussi les fichiers non lus et les
// enfants d'index non retenus comme candidats.
function pagePresence(results, skipped, omitted = 0) {
  const read = results.filter(r => r.read);
  const denied = results.filter(r => r.reason === 'REQUEST_LIMIT').length; // redirection refusée faute de requête
  const unretained = read.reduce((sum, r) => sum + Math.max(0, (r.inspection?.childCount ?? 0) - (r.inspection?.children?.length ?? 0)), 0);
  const urlsets = read.filter(r => r.inspection?.kind === 'urlset');
  return {listedIn: urlsets.filter(r => r.inspection.pageListed).map(r => r.url),
    variant: urlsets.map(r => r.inspection.pageVariant && {...r.inspection.pageVariant, file: r.url}).find(Boolean),
    partial: read.filter(r => r.inspection?.truncated).length, // lus en partie : limite Google atteinte
    urlsets: urlsets.length, indexes: read.filter(r => r.inspection?.kind === 'sitemapindex').length,
    read: read.length, known: read.length + skipped.length + unretained + omitted + denied};
}

// Lecture parallèle bornée (limits.concurrency) dans un budget de temps global.
// Le quota limits.files ne compte que les fichiers réellement lus : un 404, une
// erreur HTTP ou une redirection refusée libèrent leur emplacement, mais consomment
// le plafond limits.requests, qui compte chaque requête émise.
export async function collectSiteFiles(pageUrl, robots, fetcher = fetch, {includeLlms = true, limits = FILE_LIMITS, now} = {}) {
  const origin = new URL(pageUrl).origin;
  const robotInspection = robots.state === 'ok' ? inspectRobots(robots.body, {maxDeclarations: limits.robotsDeclarations})
    : {declarations: [], declarationCount: 0, issues: []};
  const requests = {used: 0, max: limits.requests};
  const declared = robotInspection.declarations.filter(d => d.url).map(d => ({url: d.url, depth: 0, source: 'robots.txt'}));
  const queue = [...declared.filter(d => new URL(d.url).origin === origin),
    ...['/sitemap.xml', '/sitemaps.xml'].map(path => ({url: origin + path, depth: 0, source: 'conventional-path'}))];
  const results = [], skipped = [], seen = new Set(), active = new Set();
  // Google accepte un sitemap d'un autre hôte déclaré dans robots.txt (soumission
  // entre sites). Il n'est jamais téléchargé : la restriction de même origine
  // protège contre les requêtes vers des hôtes tiers ou internes (SSRF).
  for (const item of declared) if (new URL(item.url).origin !== origin && !seen.has(requestKey(item.url))) {
    seen.add(requestKey(item.url)); skipped.push({...item, reason: 'CROSS_SITE_ROBOTS_SITEMAP'});
  }
  const budget = AbortSignal.timeout(limits.budgetMs);
  const llmsPromise = includeLlms ? fetchSiteFile(origin + '/llms.txt', origin, fetcher, {limits, requests}) : null;
  let reserved = 0; // fichiers lus + lectures en cours
  const skip = (item, reason) => { if (!seen.has(requestKey(item.url))) { seen.add(requestKey(item.url)); skipped.push({...item, reason}); } };
  while (true) {
    while (active.size < limits.concurrency && queue.length && reserved < limits.files && requests.used < requests.max && !budget.aborted) {
      const item = queue.shift();
      if (seen.has(requestKey(item.url))) continue;
      if (new URL(item.url).origin !== origin) { skip(item, 'OUTSIDE_ORIGIN'); continue; }
      if (item.depth > limits.depth) { skip(item, 'TOOL_CRAWL_LIMIT'); continue; }
      seen.add(requestKey(item.url));
      reserved++;
      const slot = results.push(null) - 1; // ordre du rapport = ordre de lancement, pas d'arrivée
      const task = fetchSitemap(item.url, origin, fetcher, {pageUrl, limits, depth: item.depth, budget, now, requests}).then(file => {
        results[slot] = {...item, ...file};
        if (!file.read) reserved--;
        if (file.inspection?.kind === 'sitemapindex') for (const child of file.inspection.children || []) queue.push({url: child, depth: item.depth + 1, source: item.url});
      }).finally(() => active.delete(task));
      active.add(task);
    }
    if (!active.size) break;
    await Promise.race(active);
  }
  // Non tentées : non vérifiées, jamais absentes.
  for (const item of queue) skip(item, budget.aborted ? 'TIME_BUDGET' : requests.used >= requests.max ? 'REQUEST_LIMIT' : 'TOOL_CRAWL_LIMIT');
  const llms = await llmsPromise;
  return {robots: robotInspection, sitemaps: results, skipped, limits, ...(budget.aborted ? {budgetExhausted: true} : {}),
    requests: requests.used, page: pagePresence(results, skipped, robotInspection.declarationCount - robotInspection.declarations.length),
    llms: llms && {...llms, body: undefined, inspection: llms.state === 'ok' ? inspectLlms(llms.body, llms.url) : undefined}};
}
