import {attr, clean, directives, documentModel, text} from './document.js';

import {sitemapIndex, sitemapEntryCount, validateProfile, assessPage, googlePolicy, nextPage} from './first-run.js';
import {userAgent} from './user-agent.js';
import {httpLinks} from './detailed-rules.js';

export const SITE_CRAWL_LIMITS = Object.freeze({
  pages: 20,
  depth: 1,
  maxPages: 20,
  maxDepth: 3,
  bytes: 2 * 1024 * 1024,
  redirects: 5,
  timeoutMs: 8000,
  linksPerPage: 500,
});

const normalize = (value, base) => {
  try {
    const url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    url.hash = '';
    return url.href;
  } catch {
    return null;
  }
};

const sameOrigin = (url, origin) => {
  try { return new URL(url).origin === origin; } catch { return false; }
};

const values = value => value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];

function shingles(value, size = 3) {
  const tokens = String(value || '').toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  if (tokens.length < 20) return new Set();
  if (tokens.length < size) return new Set([tokens.join(' ')]);
  return new Set(Array.from({length: tokens.length - size + 1}, (_, i) => tokens.slice(i, i + size).join(' ')));
}

function jaccard(a, b) {
  if (!a.size || !b.size) return null;
  let intersection = 0;
  for (const value of a) if (b.has(value)) intersection++;
  const union = a.size + b.size - intersection;
  return union ? intersection / union : null;
}

async function fetchPage(url, origin, fetcher, limits) {
  let current = url;
  const redirects = [];

  for (let i = 0; i <= limits.redirects; i++) {
    let response;
    try {
      response = await fetcher(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(limits.timeoutMs),
        headers: {
          'user-agent': userAgent('+bounded-site-crawl'),
          accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });
    } catch (error) {
      return {state: 'unknown', requestedUrl: url, finalUrl: current, reason: 'FETCH_ERROR', error: error.message, redirects};
    }

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      const location = response.headers.get('location');
      const target = location ? normalize(location, current) : null;
      if (!target) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'INVALID_REDIRECT', redirects};
      redirects.push({status: response.status, from: current, to: target});
      if (!sameOrigin(target, origin)) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'OUTSIDE_ORIGIN_REDIRECT', redirects};
      current = target;
      continue;
    }

    if (response.status >= 400) {
      await response.body?.cancel();
      return {state: 'error', requestedUrl: url, finalUrl: current, status: response.status, redirects};
    }
    if (response.status < 200 || response.status >= 300) {
      await response.body?.cancel();
      return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'UNEXPECTED_STATUS', redirects};
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const length = Number(response.headers.get('content-length') || 0);
    if (length > limits.bytes) {
      await response.body?.cancel();
      return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'TOOL_SIZE_LIMIT', redirects};
    }
    if (contentType && !/text\/html|application\/xhtml\+xml/.test(contentType)) {
      await response.body?.cancel();
      return {state: 'non-html', requestedUrl: url, finalUrl: current, status: response.status, contentType, redirects};
    }

    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of response.body || []) {
        size += chunk.byteLength;
        if (size > limits.bytes) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'TOOL_SIZE_LIMIT', redirects};
        chunks.push(chunk);
      }
    } catch (error) {
      return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'READ_ERROR', error: error.message, redirects};
    }
    return {
      state: 'ok',
      requestedUrl: url,
      finalUrl: current,
      status: response.status,
      contentType,
      redirects,
      headers: Array.from(response.headers, ([name, value]) => ({name, value})),
      html: new TextDecoder('utf-8').decode(Buffer.concat(chunks, size)),
    };
  }

  return {state: 'unknown', requestedUrl: url, finalUrl: current, reason: 'TOO_MANY_REDIRECTS', redirects};
}

function inspectPage(page, origin, limits) {
  const model = documentModel(page.html, page.finalUrl);
  const declarations = [
    ...model.links.filter(link => link.rel.includes('canonical')).map(link => ({source: 'HTML', href: link.href, base: model.baseUrl})),
    ...httpLinks(page.headers).filter(link => link.rel.includes('canonical')).map(link => ({source: 'HTTP Link', href: link.href, base: page.finalUrl})),
  ].map(({source, href, base}) => ({source, href, url: href.trim() ? normalize(href, base) : null}));
  const canonical = [...new Set(declarations.map(link => link.url).filter(Boolean))];
  const blocking = directives(model, page.headers).filter(d => ['*', 'googlebot'].includes(d.agent)
    && d.tokens.some(token => ['noindex', 'none'].includes(token)));
  const hreflang = model.links.filter(link => link.rel.includes('alternate') && link.hreflang !== undefined)
    .map(link => ({language: link.hreflang, url: normalize(link.href, model.baseUrl)})).filter(link => link.url);
  const anchors = new Map();
  for (const node of model.all('a')) {
    const href = attr(node, 'href');
    if (href === undefined) continue;
    const url = normalize(href, model.baseUrl);
    if (!url) continue;
    if (!anchors.has(url)) anchors.set(url, new Set());
    anchors.get(url).add(clean(text(node)).slice(0, 200));
  }
  const explicitNext = new Set(model.all('a').filter(node => (attr(node,'rel') || '').toLowerCase().split(/\s+/).includes('next'))
    .map(node => normalize(attr(node,'href'),model.baseUrl)));
  const uniqueLinks = [...anchors.keys()].slice(0, limits.linksPerPage);
  const main = model.all('main')[0] || model.nodes.find(node => (attr(node, 'role') || '').toLowerCase() === 'main');
  const contentText = clean(text(main || model.all('body')[0] || model.root)).slice(0, 200000);
  const entities = model.entityRecords.map(record => {
    const entity = record.value;
    let id = null;
    if (entity['@id']) {
      try {
        const candidate = new URL(entity['@id'], model.baseUrl);
        if (['http:', 'https:'].includes(candidate.protocol)) id = candidate.href;
      } catch { /* invalid entity identifier */ }
    }
    const entityTypes = values(entity['@type']).map(String);
    const name = clean(entity.name || entity.headline || '');
    if (!id && !name && !entityTypes.length) return null;
    return {id, types: entityTypes, name, path: record.path};
  }).filter(Boolean);

  return {
    title: clean(text(model.titles[0] || {nodeName: '#text', value: ''})),
    description: clean(model.metas.find(meta => meta.name === 'description')?.content),
    productIds: [...new Set(model.entityRecords.filter(r => r.schemaContext && [].concat(r.value['@type']).includes('Product'))
      .map(r => r.value.sku || r.value['@id'] || r.value.url).filter(Boolean).map(String))],
    nextLinks: uniqueLinks.filter(url => nextPage(page.finalUrl,url) || explicitNext.has(url)),
    loadMore: model.all('button').map(node => clean(text(node))).filter(label =>
      /^(afficher plus|voir plus|charger plus|show more|load more)(?: de produits| products)?$/i.test(label)).slice(0,5),
    declarations, blocking, anchors, canonical,
    hreflang,
    links: uniqueLinks,
    linksTruncated: Math.max(0, anchors.size - uniqueLinks.length),
    internalLinks: uniqueLinks.filter(url => sameOrigin(url, origin)),
    contentText,
    entities,
  };
}

const publicPage = page => ({
  url: page.requestedUrl,
  finalUrl: page.finalUrl,
  depth: page.depth,
  source: page.source,
  kind: page.kind,
  state: page.state,
  status: page.status ?? null,
  reason: page.reason ?? null,
  redirects: page.redirects || [],
  contentType: page.contentType || null,
  title: page.title || '',
  description: page.description || '',
  canonicalDeclarations: page.declarations || [],
  canonical: page.canonical || [],
  hreflang: page.hreflang || [],
  links: page.links || [],
  linksTruncated: page.linksTruncated || 0,
  contentCharacters: page.contentText?.length || 0,
  entities: page.entities || [],
});

export async function crawlSite(startUrl, {
  maxPages = SITE_CRAWL_LIMITS.pages,
  maxDepth = SITE_CRAWL_LIMITS.depth,
  files, robots, profile = [],
  fetcher = fetch,
  limits = {},
} = {}) {
  const start = normalize(startUrl, startUrl);
  if (!start) throw new Error('HTTP(S) start URL without credentials required.');
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > SITE_CRAWL_LIMITS.maxPages) {
    throw new Error(`maxPages must be between 1 and ${SITE_CRAWL_LIMITS.maxPages}.`);
  }
  if (!Number.isInteger(maxDepth) || maxDepth < 0 || maxDepth > SITE_CRAWL_LIMITS.maxDepth) {
    throw new Error(`maxDepth must be between 0 and ${SITE_CRAWL_LIMITS.maxDepth}.`);
  }

  const effective = {...SITE_CRAWL_LIMITS, ...limits, pages: maxPages, depth: maxDepth};
  const origin = new URL(start).origin;
  const queue = [{url: start, depth: 0, source: null, kind: 'entry'}];
  const queued = new Set([start]);
  const pages = [];

  const enqueue = (url, depth, source, kind) => {
    const target = normalize(url, source || start);
    if (!target || !sameOrigin(target, origin) || queued.has(target) || depth > maxDepth) return;
    queued.add(target);
    queue.push({url: target, depth, source, kind});
  };

  validateProfile(profile);
  const listed = sitemapIndex(files);
  const candidates = [...listed.keys()].filter(url => sameOrigin(url,origin) && url !== start && !new URL(url).hash);
  const sampleSize = Math.min(candidates.length, Math.ceil((maxPages - 1) / 3));
  for (let i = 0; i < sampleSize; i++) {
    const url = candidates[Math.floor(i * candidates.length / sampleSize)];
    enqueue(url, 0, start, 'sitemap');
  }
  while (queue.length && pages.length < maxPages) {
    const item = queue.shift();
    const fetched = await fetchPage(item.url, origin, fetcher, effective);
    const page = {...item, ...fetched};
    if (fetched.state === 'ok') Object.assign(page, inspectPage(fetched, origin, effective));
    pages.push(page);

    if (fetched.state === 'ok' && item.depth < maxDepth) {
      // Canonical and hreflang targets have priority over ordinary internal links.
      for (const target of page.nextLinks) enqueue(target, item.depth + 1, page.finalUrl, 'pagination');
      for (const target of page.canonical) enqueue(target, item.depth + 1, page.finalUrl, 'canonical');
      for (const alt of page.hreflang) enqueue(alt.url, item.depth + 1, page.finalUrl, 'hreflang');
      for (const target of page.internalLinks) enqueue(target, item.depth + 1, page.finalUrl, 'link');
    }
  }

  const byRequested = new Map();
  const byFinal = new Map();
  for (const page of pages) {
    byRequested.set(page.requestedUrl, page);
    if (page.finalUrl) byFinal.set(page.finalUrl, page);
  }
  const resolvePage = url => byRequested.get(url) || byFinal.get(url);

  const brokenLinks = [];
  const unverifiedLinks = [];
  for (const page of pages.filter(p => p.state === 'ok')) {
    for (const target of page.internalLinks) {
      const checked = resolvePage(target);
      if (!checked) unverifiedLinks.push({source: page.finalUrl, target, reason: 'NOT_FETCHED_WITHIN_LIMITS'});
      else if (checked.state === 'error') brokenLinks.push({source: page.finalUrl, target, status: checked.status, anchors: [...page.anchors.get(target)]});
      else if (checked.state === 'unknown') unverifiedLinks.push({source: page.finalUrl, target, reason: checked.reason || 'UNKNOWN'});
    }
  }

  const canonicalChecks = [];
  for (const page of pages.filter(p => p.state === 'ok')) {
    for (const target of page.canonical) {
      if (!sameOrigin(target, origin)) {
        canonicalChecks.push({source: page.finalUrl, target, status: 'unverified-external-origin'});
        continue;
      }
      const checked = resolvePage(target);
      if (!checked) canonicalChecks.push({source: page.finalUrl, target, status: 'unverified-limit'});
      else if (checked.state === 'error') canonicalChecks.push({source: page.finalUrl, target, status: 'error', httpStatus: checked.status});
      else if (checked.state === 'unknown') canonicalChecks.push({source: page.finalUrl, target, status: 'unverified', reason: checked.reason});
      else canonicalChecks.push({
        source: page.finalUrl,
        target,
        status: checked.blocking?.length ? 'noindex' : checked.redirects?.length ? 'redirected' : 'ok',
        declarations: page.declarations.filter(link => link.url === target),
        redirects: checked.redirects,
        targetCanonical: checked.canonical ?? null,
        targetBlocking: checked.blocking ?? null,
        httpStatus: checked.status,
        finalUrl: checked.finalUrl,
      });
    }
  }

  const hreflangChecks = [];
  for (const page of pages.filter(p => p.state === 'ok')) {
    for (const alt of page.hreflang) {
      if (!sameOrigin(alt.url, origin)) {
        hreflangChecks.push({source: page.finalUrl, language: alt.language, target: alt.url, status: 'unverified-external-origin'});
        continue;
      }
      const checked = resolvePage(alt.url);
      if (!checked) hreflangChecks.push({source: page.finalUrl, language: alt.language, target: alt.url, status: 'unverified-limit'});
      else if (checked.state !== 'ok') {
        hreflangChecks.push({
          source: page.finalUrl,
          language: alt.language,
          target: alt.url,
          status: checked.state === 'error' ? 'error' : 'unverified',
          httpStatus: checked.status ?? null,
          reason: checked.reason ?? null,
        });
      } else {
        const sourceUrl = normalize(page.finalUrl, page.finalUrl);
        const reciprocal = checked.hreflang.some(link => link.url === sourceUrl);
        hreflangChecks.push({
          source: page.finalUrl,
          language: alt.language,
          target: alt.url,
          status: reciprocal ? 'ok' : 'missing-return-link',
          reciprocal,
          targetCanonical: checked.canonical,
          returnLinks: checked.hreflang.filter(link => link.url === sourceUrl),
        });
      }
    }
  }

  const contentSimilarity = [];
  const comparable = pages.filter(page => page.state === 'ok' && page.contentText).map(page => ({
    page,
    shingles: shingles(page.contentText),
  })).filter(item => item.shingles.size);
  for (let i = 0; i < comparable.length; i++) {
    for (let j = i + 1; j < comparable.length; j++) {
      const similarity = jaccard(comparable[i].shingles, comparable[j].shingles);
      if (similarity !== null && similarity >= 0.70) contentSimilarity.push({
        urlA: comparable[i].page.finalUrl,
        urlB: comparable[j].page.finalUrl,
        similarity: Number(similarity.toFixed(4)),
        review: similarity >= 0.85,
      });
    }
  }
  contentSimilarity.sort((a, b) => b.similarity - a.similarity);

  const entitiesById = new Map();
  for (const page of pages.filter(page => page.state === 'ok')) {
    for (const entity of page.entities || []) if (entity.id) {
      if (!entitiesById.has(entity.id)) entitiesById.set(entity.id, []);
      entitiesById.get(entity.id).push({url: page.finalUrl, name: entity.name, types: entity.types});
    }
  }
  const entityConflicts = [];
  for (const [id, occurrences] of entitiesById) {
    const names = [...new Set(occurrences.map(item => item.name).filter(Boolean))];
    const typeSets = [...new Set(occurrences.map(item => [...item.types].sort().join('|')).filter(Boolean))];
    if (names.length > 1 || typeSets.length > 1) entityConflicts.push({id, names, typeSets, occurrences});
  }

  const discovered = new Set([start]);
  for (const page of pages.filter(p => p.state === 'ok')) {
    for (const url of [...page.internalLinks, ...page.canonical, ...page.hreflang.map(link => link.url)]) discovered.add(url);
  }
  const verified = [...discovered].filter(url => {
    const target = resolvePage(url);
    return target && target.state !== 'unknown';
  }).length;
  const groups = new Map();
  for (const link of brokenLinks) {
    if (!groups.has(link.target)) groups.set(link.target, {target: link.target, status: link.status, occurrences: []});
    groups.get(link.target).occurrences.push({source: link.source, anchors: link.anchors});
  }
  const samples = new Map();
  for (const page of pages.filter(p => p.state === 'ok' && !p.blocking.length && p.canonical.length <= 1)) {
    if (!page.canonical.length || page.canonical[0] === page.finalUrl) samples.set(page.finalUrl, page);
  }
  const duplicateMetadata = [];
  for (const field of ['title', 'description']) {
    const byValue = new Map();
    for (const [url, page] of samples) {
      if (!page[field]) continue;
      if (!byValue.has(page[field])) byValue.set(page[field], []);
      byValue.get(page[field]).push(url);
    }
    for (const [value, urls] of byValue) if (urls.length > 1) duplicateMetadata.push({field, value, urls});
  }

  const policy = googlePolicy(robots,start);
  const assessments = pages.map(page => assessPage(page,policy,profile));
  const sitemapChecks = assessments.filter(page => listed.has(page.url)).map(page => ({...page, sitemaps:[...listed.get(page.url)]}));
  const pagination = pages.filter(page => page.state === 'ok').flatMap(page => page.nextLinks.map(url => {
    const next = byRequested.get(url);
    const comparable = !!page.productIds.length && !!next?.productIds?.length;
    return {source:page.finalUrl, target:url, htmlLink:true, state:next?.state || 'unvisited',
      canonical:next?.canonical || [], newProductIds:comparable ? next.productIds.filter(id => !page.productIds.includes(id)) : null};
  }));
  const skipped = queue.map(item => ({...item, reason: 'PAGE_LIMIT'}));

  return {
    schemaVersion: 1,
    startUrl: start,
    origin,
    limits: effective,
    summary: {
      discoveredTargets: discovered.size, verifiedTargets: verified, unverifiedTargets: discovered.size - verified,
      metadataSamplePages: samples.size,
      pagesFetched: pages.length,
      pagesOk: pages.filter(p => p.state === 'ok').length,
      brokenInternalLinks: brokenLinks.length,
      unverifiedInternalLinks: unverifiedLinks.length,
      canonicalTargetsChecked: canonicalChecks.filter(x => !x.status.startsWith('unverified')).length,
      canonicalIssues: canonicalChecks.filter(x => ['error', 'redirected', 'noindex'].includes(x.status)).length,
      hreflangTargetsChecked: hreflangChecks.filter(x => !x.status.startsWith('unverified')).length,
      hreflangIssues: hreflangChecks.filter(x => ['error', 'missing-return-link'].includes(x.status)).length,
      nearDuplicatePairs: contentSimilarity.filter(pair => pair.review).length,
      entityConflicts: entityConflicts.length,
      skippedByPageLimit: skipped.length,
    },
    assessments, pagination, sitemapChecks,
    loadMoreControls:pages.filter(p => p.loadMore?.length && !p.nextLinks.length).map(p => ({url:p.finalUrl,labels:p.loadMore})),
    sitemapCoverage:{available:!!files, declared:sitemapEntryCount(files), attempted:sitemapChecks.length,
      htmlChecked:sitemapChecks.filter(p=>p.state==='ok').length, skippedFiles:files?.skipped?.length ?? null},
    pages: pages.map(publicPage),
    duplicateMetadata,
    brokenDestinations: [...groups.values()],
    brokenLinks,
    unverifiedLinks: unverifiedLinks.slice(0, 500),
    canonicalChecks,
    hreflangChecks,
    contentSimilarity,
    entityConflicts,
    skipped,
    notes: [
      'Bounded same-origin crawl only. External canonical and hreflang targets are reported but not fetched.',
      'A successful fetch does not prove search-engine crawling, indexing or selected canonical status.',
      'Content similarity uses local word shingles only; 0.85 is a review threshold, not a search-engine penalty threshold.',
      'Entity conflicts only compare repeated JSON-LD @id declarations observed inside the bounded crawl.',
    ],
  };
}
