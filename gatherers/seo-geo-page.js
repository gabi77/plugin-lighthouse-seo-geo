import {Gatherer} from 'lighthouse';
import RobotsTxt from 'lighthouse/core/gather/gatherers/seo/robots-txt.js';
import {fetchRobots, rateLimitedRobots} from 'lighthouse-seo-geo-core/robots.js';
import {collectSiteFiles} from 'lighthouse-seo-geo-core/site-files.js';

export default class SeoGeoPage extends Gatherer {
  meta = {supportedModes: ['navigation'], dependencies: {RobotsTxt: RobotsTxt.symbol}};
  async getArtifact({driver, dependencies}) {
    const rendered = await driver.executionContext.evaluate(() => ({
      url: location.href,
      // Snapshot only; no interaction, clicks or authenticated external requests.
      text: (document.querySelector('main, [role="main"]') || document.body)?.innerText?.slice(0, 200000) || '',
      title: document.title,
      metas: [...document.querySelectorAll('meta[name]')].map(n => ({name: n.name.toLowerCase(), content: n.content})),
      canonicals: [...document.querySelectorAll('link[rel~="canonical"]')].map(n => n.href),
      visibleOffers: [...document.querySelectorAll('[itemscope][itemid][itemtype]')].filter(scope =>
        /^https?:\/\/schema\.org\/Offer$/.test(scope.getAttribute('itemtype'))).slice(0, 200).map(scope => {
        const visibleValue = property => {
          const nodes = [...scope.querySelectorAll(`[itemprop~="${property}"]`)].filter(node =>
            node.closest('[itemscope]') === scope && node.checkVisibility({opacityProperty: true, visibilityProperty: true}));
          return nodes.length === 1 ? nodes[0].innerText?.trim() : undefined;
        };
        return {id: scope.itemId, price: visibleValue('price'), currency: visibleValue('priceCurrency')};
      }),
      jsonldCount: [...document.scripts].filter(n => n.type.trim().toLowerCase() === 'application/ld+json').length,
      headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].slice(0, 200)
        .map(n => ({tag: n.tagName, text: n.innerText.slice(0, 300)})),
    }), {args: [], useIsolation: true});
    // The native artifact has no redirect chain or anonymous-request guarantee.
    // Keep the bounded public fetch for policy checks, but never retry a native 429.
    const robots = dependencies.RobotsTxt.status === 429 ? rateLimitedRobots(rendered.url) : await fetchRobots(rendered.url);
    return {rendered, robots, files: await collectSiteFiles(rendered.url, robots, fetch, {includeLlms: false})};
  }
}
