import {Gatherer} from 'lighthouse';
import {fetchRobots} from 'lighthouse-seo-geo-core/robots.js';

export default class SeoGeoPage extends Gatherer {
  meta = {supportedModes: ['navigation']};
  async getArtifact({driver}) {
    const rendered = await driver.executionContext.evaluate(() => ({
      url: location.href,
      // Snapshot only; no interaction, clicks or authenticated external requests.
      text: (document.querySelector('main, [role="main"]') || document.body)?.innerText?.slice(0, 200000) || '',
      title: document.title,
      headings: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].slice(0, 200)
        .map(n => ({tag: n.tagName, text: n.innerText.slice(0, 300)})),
    }), {args: [], useIsolation: true});
    return {rendered, robots: await fetchRobots(rendered.url)};
  }
}
