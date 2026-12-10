export function observeFields(definitions) {
  if (window !== window.top) return;
  const observed = {};
  const selectors = Object.entries(definitions).map(([field, rules]) => [field, rules.map(rule =>
    (rule.tag || '') + (rule.attr ? '[' + rule.attr + (rule.value ? '~="' + rule.value + '"' : '') + ']' : ''))]);
  let finish;
  window.__lhGeoFieldsDone = new Promise(resolve => { finish = resolve; });
  let endedAt;
  let lcp;
  let timer;
  function sample() {
    const root = document.querySelector('main, [role="main"]') || document.querySelector('article') || document.body;
    if (!root) return;
    for (const [field, choices] of selectors) {
      if (observed[field]) continue;
      for (const selector of choices) {
        // Skip hidden metadata and unrelated navigation before considering a match.
        // Limit candidates for broad selectors such as p on large documents.
        const nodes = root.querySelectorAll(selector);
        for (let i = 0; i < Math.min(nodes.length, 8); i++) {
          const node = nodes[i];
          if (node.closest('nav,aside,footer,template,[hidden],[aria-hidden="true"]') ||
              !node.checkVisibility({opacityProperty: true, visibilityProperty: true})) continue;
          const value = node.innerText?.trim().replace(/\s+/gu, ' ').slice(0, 140);
          if (!value || (['price','rating','reviewCount'].includes(field) && !/\d/u.test(value))) continue;
          observed[field] = {time: performance.now(), value, selector: node.id ? '#' + CSS.escape(node.id).slice(0, 120) : selector};
          break;
        }
        if (observed[field]) break;
      }
    }
  }
  function stop() {
    if (endedAt !== undefined) return;
    clearInterval(timer);
    document.removeEventListener('DOMContentLoaded', sample);
    sample();
    lcp = window.__lhSeoGeoReadTimeline?.() ?? null;
    endedAt = performance.now();
    finish(true);
  }
  document.addEventListener('DOMContentLoaded', sample, {once: true});
  timer = setInterval(() => {
    if (performance.now() >= 8000) stop();
    else sample();
  }, 200);
  window.__lhGeoReadFields = () => {
    stop();
    const responseEnd = performance.getEntriesByType('navigation')[0]?.responseEnd;
    const fields = {observed, endedAt, responseEnd: responseEnd > 0 ? responseEnd : null,
      article: document.querySelectorAll('article').length === 1,
      product: document.querySelectorAll('[itemtype~="https://schema.org/Product"], [itemtype~="http://schema.org/Product"]').length === 1};
    return {fields, lcp};
  };
}
