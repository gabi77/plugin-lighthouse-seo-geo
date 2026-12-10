import {attr, clean, text, types} from './document.js';
import {fieldSelectors, profileFields, optionalProfileFields} from './timeline-fields.js';

const articleTypes = ['Article', 'NewsArticle', 'BlogPosting'];
const scalar = value => ['string', 'number'].includes(typeof value) ? clean(value).slice(0, 140) : '';

function selectProfile(model, capture) {
  const records = model.entityRecords.filter(r => r.schemaContext);
  const products = records.filter(r => types(r.value).includes('Product'));
  const articles = records.filter(r => types(r.value).some(type => articleTypes.includes(type)));
  if (products.length === 1 && !articles.length) return {profile: 'product', record: products[0]};
  if (articles.length === 1 && !products.length) return {profile: 'article', record: articles[0]};
  if (products.length || articles.length) return {profile: 'page'};
  if (capture?.product) return {profile: 'product'};
  return {profile: capture?.article ? 'article' : 'page'};
}

function structuredFields(record, model, profile) {
  if (!record) return {};
  const data = record.value;
  const result = {};
  function add(field, value, path) {
    if (scalar(value)) result[field] = {value: scalar(value), proof: record.path + '.' + path};
  }
  if (profile === 'article') {
    add('title', data.headline, 'headline');
    add('date', data.datePublished, 'datePublished');
    add('modified', data.dateModified, 'dateModified');
    add('intro', data.articleBody, 'articleBody');
    const author = model.dereference(data.author);
    add('author', author?.name ?? author, author?.name ? 'author.name' : 'author');
  } else {
    add('title', data.name, 'name');
    add('sku',data.sku,'sku');
    const ratings=[].concat(data.aggregateRating||[]);
    if(ratings.length===1){const rating=model.dereference(ratings[0]);add('rating',rating?.ratingValue,'aggregateRating.ratingValue');add('reviewCount',rating?.reviewCount,'aggregateRating.reviewCount');}
    const offers = [].concat(data.offers || []);
    if (offers.length === 1) {
      const offer = model.dereference(offers[0]);
      const path = Array.isArray(data.offers) ? 'offers[0].' : 'offers.';
      for (const [field, key] of [['price', 'price'], ['currency', 'priceCurrency'], ['stock', 'availability']]) {
        add(field, offer?.[key], path + key);
      }
    }
  }
  return result;
}

function sourceFields(model, fields) {
  const root = model.nodes.find(n => n.tagName === 'main' || attr(n, 'role') === 'main') ||
    model.all('article')[0] || model.all('body')[0];
  const nodes = [];
  function walk(node) {
    if (!node?.tagName || ['aside', 'footer', 'nav', 'script', 'style', 'template'].includes(node.tagName)) return;
    nodes.push(node);
    for (const child of node.childNodes || []) walk(child);
  }
  walk(root);
  const found = {};
  for (const field of fields) {
    for (const {tag, attr: key, value} of fieldSelectors[field]) {
      const node = nodes.find(n => (!tag || n.tagName === tag) && (!key ||
        (value ? attr(n, key)?.split(/\s+/u).includes(value) : attr(n, key) !== undefined)));
      if (!node) continue;
      const snippet = scalar(attr(node, 'content') || attr(node, 'datetime') || text(node).trim() || attr(node, 'href'));
      if (!snippet || (field === 'price' && !/\d/u.test(snippet))) continue;
      found[field] = {value: snippet, proof: '<' + node.tagName + '> · L' + (node.sourceCodeLocation?.startLine??'?')};
      break;
    }
  }
  return found;
}

export function fieldTimeline(model, capture, lcp) {
  const {profile, record} = selectProfile(model, capture);
  const optional=optionalProfileFields[profile];
  const json = structuredFields(record, model, profile);
  const html = sourceFields(model, [...profileFields[profile],...optional]);
  const fields=[...profileFields[profile],...optional.filter(f=>html[f]||json[f]||capture?.observed?.[f])];
  const rows = [];
  function event(kind, time, field = '', value = '', proof = '') {
    rows.push({kind, time: Number.isFinite(time) ? Math.round(time) : null, field, value, proof});
  }
  event('start', 0, '', '', 'PerformanceNavigationTiming.startTime');
  for (const field of fields) {
    for (const [kind, source] of [['html', html], ['json', json]]) {
      if (source[field]) event(kind, capture?.responseEnd, field, source[field].value, source[field].proof);
    }
    const seen = capture?.observed?.[field];
    if (seen) event('dom', seen.time, field, seen.value, seen.selector);
    else {
      const selectors = fieldSelectors[field].map(rule => (rule.tag || '') +
        (rule.attr ? '[' + rule.attr + (rule.value ? '~="' + rule.value + '"' : '') + ']' : ''));
      event(capture ? 'missing' : 'unverified', capture?.endedAt, field, '', selectors.join(', '));
    }
  }
  if (Number.isFinite(lcp?.lastCandidate)) event('lcp', lcp.lastCandidate, '', '', 'largest-contentful-paint · startTime');
  else event(lcp?.supported ? 'noLcp' : 'unverifiedLcp', capture?.endedAt);
  event('end', capture?.endedAt, '', '', capture ? 'performance.now()' : '');
  return {profile, rows: rows.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity))};
}
