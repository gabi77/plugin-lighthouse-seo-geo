import {Gatherer} from 'lighthouse';

// Runs before page scripts. Observe the main document without interacting with it.
function observeTimeline() {
  if (window !== window.top) return;
  const times = {supported: false, firstCandidate: null, lastCandidate: null, candidates: 0,
    firstInput: null, firstScroll: null, firstMandatory: null};
  const accept = entries => {
    for (const entry of entries) {
      times.firstCandidate ??= entry.startTime;
      times.lastCandidate = entry.startTime;
      times.candidates++;
    }
  };
  let observer;
  if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
    observer = new PerformanceObserver(list => accept(list.getEntries()));
    observer.observe({type: 'largest-contentful-paint', buffered: true});
    times.supported = true;
  }
  const input = event => { if (event.isTrusted) times.firstInput ??= performance.now(); };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    document.addEventListener(type, input, {capture: true, passive: true});
  }
  const scroll = event => {
    if (times.firstMandatory && times.firstScroll) return;
    const el = event.target === document ? document.scrollingElement : event.target;
    if (!(el instanceof Element)) return;
    const time = performance.now();
    const snap = getComputedStyle(el).scrollSnapType;
    const bounds = el.getBoundingClientRect();
    const record = {time, snap, element: el.localName + (el.id ? '#' + el.id.slice(0,100) : ''),
      x: el.scrollLeft, y: el.scrollTop, offscreen: bounds.bottom <= 0 || bounds.top >= innerHeight ||
        bounds.right <= 0 || bounds.left >= innerWidth};
    times.firstScroll ??= record;
    if (/\bmandatory\b/.test(snap)) times.firstMandatory ??= record;
  };
  document.addEventListener('scroll', scroll, {capture: true, passive: true});
  window.__lhSeoGeoReadTimeline = () => {
    if (observer) { accept(observer.takeRecords()); observer.disconnect(); }
    document.removeEventListener('scroll', scroll, true);
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) document.removeEventListener(type, input, true);
    return times;
  };
}
export default class LcpTimeline extends Gatherer {
  meta = {supportedModes:['navigation']};
  async startInstrumentation({driver}) {
    await driver.executionContext.evaluateOnNewDocument(observeTimeline, {args:[]});
  }
  async getArtifact({driver}) {
    return driver.executionContext.evaluate(() => window.__lhSeoGeoReadTimeline?.() ?? null, {args:[]});
  }
}
