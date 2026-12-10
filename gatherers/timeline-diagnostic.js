import {Gatherer} from 'lighthouse';
import UrlUtils from 'lighthouse/core/lib/url-utils.js';
import {emulate} from 'lighthouse/core/lib/emulation.js';
import {prepareThrottlingAndNetwork} from 'lighthouse/core/gather/driver/prepare.js';
import {ProtocolSession} from 'lighthouse/core/gather/session.js';
import {fieldSelectors} from '../packages/core/timeline-fields.js';
import {observeFields} from './geo-field-observer.js';
import {observeTimeline} from './lcp-timeline.js';

// Lighthouse calls getArtifact after stopping its trace. No plugin observer is
// installed in the measured document, including when using --config-path directly.
export default class TimelineDiagnostic extends Gatherer {
  meta = {supportedModes: ['navigation']};

  async getArtifact({page, baseArtifacts, settings}) {
    const {requestedUrl, mainDocumentUrl, finalDisplayedUrl} = baseArtifacts.URL;
    if (!/^https?:\/\//i.test(requestedUrl)) return null;
    let context;
    let session;
    try {
      context = await page.browser().createBrowserContext();
      const diagnostic = await context.newPage();
      session = new ProtocolSession(await diagnostic.createCDPSession());
      await session.sendCommand('Network.enable');
      await emulate(session, settings);
      await prepareThrottlingAndNetwork(session, settings);
      await diagnostic.evaluateOnNewDocument(observeTimeline);
      await diagnostic.evaluateOnNewDocument(observeFields, fieldSelectors);
      await diagnostic.bringToFront();
      const response = await diagnostic.goto(requestedUrl, {
        waitUntil: 'domcontentloaded', timeout: settings.maxWaitForLoad,
      });
      if (!response?.ok() || !UrlUtils.equalWithExcludedFragments(response.url(), mainDocumentUrl)) return null;
      const html = await response.text();
      // Do not retain a second unbounded document in the diagnostic artifact.
      if (html.length > 5_000_000) return null;
      // Give the in-page sampler at most eight seconds from navigation start.
      await diagnostic.waitForFunction(() => window.__lhGeoFieldsDone, {timeout: 10000});
      const capture = await diagnostic.evaluate(() => ({
        url: location.href, ...window.__lhGeoReadFields(),
      }));
      return capture.url === finalDisplayedUrl ? {...capture, html} : null;
    } catch {
      // An unavailable diagnostic must not discard the completed native measurement.
      return null;
    } finally {
      await session?.dispose();
      await context?.close();
    }
  }
}
