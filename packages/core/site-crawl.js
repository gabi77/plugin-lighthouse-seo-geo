import {attr, clean, documentModel, text} from './document.js';

export const SITE_CRAWL_LIMITS = Object.freeze({
  pages: 20,
  depth: 1,
  maxPages: 50,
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
          'user-agent': 'lighthouse-seo-geo/0.1.0 (+bounded-site-crawl)',
          accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });
    } catch (error) {
      return {state: 'unknown', requestedUrl: url, finalUrl: current, reason: 'FETCH_ERROR', error: error.message, redirects};
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      const target = location ? normalize(location, current) : null;
      if (!target) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'INVALID_REDIRECT', redirects};
      redirects.push({status: response.status, from: current, to: target});
      if (!sameOrigin(target, origin)) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'OUTSIDE_ORIGIN_REDIRECT', redirects};
      current = target;
      continue;
    }

    if (response.status >= 400) return {state: 'error', requestedUrl: url, finalUrl: current, status: response.status, redirects};
    if (response.status < 200 || response.status >= 300) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'UNEXPECTED_STATUS', redirects};

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const length = Number(response.headers.get('content-length') || 0);
    if (length > limits.bytes) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'TOOL_SIZE_LIMIT', redirects};
    if (contentType && !/text\/html|application\/xhtml\+xml/.test(contentType)) {
      return {state: 'non-html', requestedUrl: url, finalUrl: current, status: response.status, contentType, redirects};
    }

    let bytes;
    try { bytes = new Uint8Array(await response.arrayBuffer()); }
    catch (error) { return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'READ_ERROR', error: error.message, redirects}; }

    if (bytes.byteLength > limits.bytes) return {state: 'unknown', requestedUrl: url, finalUrl: current, status: response.status, reason: 'TOOL_SIZE_LIMIT', redirects};

    return {
      state: 'ok',
      requestedUrl: url,
      finalUrl: current,
      status: response.status,
      contentType,
      redirects,
      html: new TextDecoder('utf-8').decode(bytes),
    };
  }

  return {state: 'unknown', requestedUrl: url, finalUrl: current, reason: 'TOO_MANY_REDIRECTS', redirects};
}

function inspectPage(page, origin, limits) {
  const model = documentModel(page.html, page.finalUrl);
  const canonical = model.links.filter(link => link.rel.includes('canonical'))
    .map(link => normalize(link.href, model.baseUrl)).filter(Boolean);
  const hreflang = model.links.filter(link => link.rel.includes('alternate') && link.hreflang !== undefined)
    .map(link => ({language: link.hreflang, url: normalize(link.href, model.baseUrl)})).filter(link => link.url);
  const links = model.all('a').map(node => normalize(attr(node, 'href'), model.baseUrl)).filter(Boolean);
  const uniqueLinks = [...new Set(links)].slice(0, limits.linksPerPage);

  return {
    title: clean(text(model.all('title')[0] || {nodeName: '#text', value: ''})),
    canonical,
    hreflang,
    links: uniqueLinks,
    linksTruncated: Math.max(0, new Set(links).size - uniqueLinks.length),
    internalLinks: uniqueLinks.filter(url => sameOrigin(url, origin)),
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
  canonical: page.canonical || [],
  hreflang: page.hreflang || [],
  links: page.links || [],
  linksTruncated: page.linksTruncated || 0,
});

export async function crawlSite(startUrl, {
  maxPages = SITE_CRAWL_LIMITS.pages,
  maxDepth = SITE_CRAWL_LIMITS.depth,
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

  while (queue.length && pages.length < maxPages) {
    const item = queue.shift();
    const fetched = await fetchPage(item.url, origin, fetcher, effective);
    const page = {...item, ...fetched};
    if (fetched.state === 'ok') Object.assign(page, inspectPage(fetched, origin, effective));
    pages.push(page);

    if (fetched.state === 'ok' && item.depth < maxDepth) {
      // Canonical and hreflang targets have priority over ordinary internal links.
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
      else if (checked.state === 'error') brokenLinks.push({source: page.finalUrl, target, status: checked.status});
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
        status: checked.redirects?.length ? 'redirected' : 'ok',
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
        });
      }
    }
  }

  const skipped = queue.map(item => ({...item, reason: 'PAGE_LIMIT'}));

  return {
    schemaVersion: 1,
    startUrl: start,
    origin,
    limits: effective,
    summary: {
      pagesFetched: pages.length,
      pagesOk: pages.filter(p => p.state === 'ok').length,
      brokenInternalLinks: brokenLinks.length,
      unverifiedInternalLinks: unverifiedLinks.length,
      canonicalTargetsChecked: canonicalChecks.length,
      canonicalIssues: canonicalChecks.filter(x => ['error', 'redirected'].includes(x.status)).length,
      hreflangTargetsChecked: hreflangChecks.length,
      hreflangIssues: hreflangChecks.filter(x => ['error', 'missing-return-link'].includes(x.status)).length,
      skippedByPageLimit: skipped.length,
    },
    pages: pages.map(publicPage),
    brokenLinks,
    unverifiedLinks: unverifiedLinks.slice(0, 500),
    canonicalChecks,
    hreflangChecks,
    skipped,
    notes: [
      'Bounded same-origin crawl only. External canonical and hreflang targets are reported but not fetched.',
      'A successful fetch does not prove search-engine crawling, indexing or selected canonical status.',
    ],
  };
}
