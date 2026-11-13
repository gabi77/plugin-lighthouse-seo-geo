import {Audit} from 'lighthouse';
import {message} from '../packages/core/i18n.js';
export function classifyTimeline(t) {
  if (!t?.supported) return 'unverified';
  const snap = t.firstMandatory;
  if (snap && (t.firstInput === null || snap.time < t.firstInput) &&
      (t.firstCandidate === null || snap.time < t.firstCandidate)) return 'early-snap';
  return t.firstCandidate === null ? 'no-candidate' : 'candidate';
}
export default class SnapAudit extends Audit {
  static get meta() {
    return {id:'perf-lcp-scroll-snap', requiredArtifacts:['TimelineDiagnostic','settings'], scoreDisplayMode:'informative',
      title:message('snap.title','LCP et défilement initial','LCP and initial scrolling'),
      description:message('snap.description','Défilements et candidats LCP observés lors du second chargement, après la mesure Lighthouse. [Étude de cas](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).',
        'Scroll events and LCP candidates on the second load, after Lighthouse measurement. [Case study](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).')};
  }
  static audit({TimelineDiagnostic, settings}) {
    const t = TimelineDiagnostic?.lcp;
    const local = (fr,en) => settings.locale.startsWith('fr') ? fr : en;
    const label = {
      'unverified':local('Observation indisponible','Observation unavailable'),
      'early-snap':local('◇ Défilement mandatory avant tout candidat observé. Comparer plusieurs chargements avec activation différée du snap.',
        '◇ Mandatory scroll before any observed candidate. Compare repeated loads with snap enabled later.'),
      'no-candidate':local('Aucun candidat observé. Cause indéterminée.','No candidate observed. Cause undetermined.'),
      candidate:local('✓ Candidat LCP observé','✓ LCP candidate observed'),
    };
    const rows = [];
    const add = (event,time,detail='') => { if (Number.isFinite(time)) rows.push({event,time,detail}); };
    for (const [name,rec] of [['scroll',t?.firstScroll],['scroll (mandatory)',t?.firstMandatory]]) {
      if (rec && !(name==='scroll' && t.firstMandatory?.time===rec.time)) add(name,rec.time,
        `${rec.element} · ${rec.snap} · x=${rec.x} y=${rec.y} · ${rec.offscreen ? local('hors écran','offscreen') : local('à l’écran','onscreen')}`);
    }
    add(local('Première entrée utilisateur','First user input'),t?.firstInput);
    add(local('Premier candidat LCP','First LCP candidate'),t?.firstCandidate);
    if (t?.candidates > 1) add(local('Dernier candidat LCP','Last LCP candidate'),t.lastCandidate);
    return {score:null,displayValue:label[classifyTimeline(t)],details:Audit.makeTableDetails([
      {key:'event',valueType:'text',label:local('Événement','Event')},{key:'time',valueType:'numeric',label:'ms'},
      {key:'detail',valueType:'text',label:local('Observation','Evidence')}],rows.sort((a,b)=>a.time-b.time))};
  }
}
