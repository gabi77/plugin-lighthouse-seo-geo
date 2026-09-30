import robotsParser from 'robots-parser';

export const agents = [
  ['Googlebot', 'Recherche Google, y compris fonctionnalités IA'],
  ['bingbot', 'Recherche Bing'],
  ['OAI-SearchBot', 'Recherche OpenAI'],
  ['GPTBot', 'Entraînement OpenAI — choix indépendant de la recherche'],
];

// An unavailable, challenged or malformed response must never become a pass.
export async function fetchRobots(pageUrl, fetcher = fetch) {
  const origin = new URL(pageUrl).origin;
  let url = new URL('/robots.txt', origin).href;
  const signal = AbortSignal.timeout(8000);
  try {
    for (let hop = 0; hop <= 5; hop++) {
      const res = await fetcher(url, {redirect: 'manual', signal,
        headers: {'User-Agent': 'LighthouseSeoGeoAudit/0.1 (+robots-diagnostic)', 'Accept': 'text/plain'}});
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const target = res.headers.get('location');
        await res.body?.cancel();
        if (!target) return {state: 'unknown', url, reason: 'Redirection sans cible'};
        const next = new URL(target, url);
        if (next.origin !== origin) return {state: 'unknown', url, reason: 'Redirection inter-origine non suivie'};
        url = next.href;
        continue;
      }
      if ([404, 410].includes(res.status)) {
        await res.body?.cancel();
        return {state: 'absent', status: res.status, url};
      }
      if (res.status !== 200) {
        await res.body?.cancel();
        return {state: 'unknown', status: res.status, url, reason: `HTTP ${res.status}`};
      }
      const parts = [];
      let size = 0;
      for await (const chunk of res.body || []) {
        size += chunk.byteLength;
        if (size > 512000) return {state: 'unknown', url, reason: 'Fichier supérieur à 500 Kio'};
        parts.push(chunk);
      }
      const body = Buffer.concat(parts).toString('utf8');
      const contentType = res.headers.get('content-type') || '';
      if (/text\/html/i.test(contentType) || /<(?:!doctype|html|body)\b/i.test(body)) {
        return {state: 'unknown', url, reason: 'Réponse HTML, possible challenge ou page d’erreur'};
      }
      // A genuinely empty/comment-only file allows crawling; arbitrary text is unknown.
      const meaningful = body.split(/\r?\n/).map(l => l.replace(/#.*/, '').trim()).filter(Boolean);
      if (meaningful.length && !meaningful.some(l => /^(user-agent|sitemap)\s*:/i.test(l))) {
        return {state: 'unknown', url, reason: 'Contenu non reconnu comme robots.txt'};
      }
      return {state: 'ok', status: 200, url, body};
    }
    return {state: 'unknown', url, reason: 'Trop de redirections'};
  } catch (error) {
    return {state: 'unknown', url, reason: error.name === 'TimeoutError' ? 'Délai de 8 secondes dépassé' : 'Échec réseau'};
  }
}

export function robotDecisions(artifact, pageUrl) {
  if (!['ok', 'absent'].includes(artifact.state)) return agents.map(([agent, purpose]) => ({agent, purpose, allowed: undefined}));
  const parser = robotsParser(new URL('/robots.txt', pageUrl).href, artifact.body || '');
  return agents.map(([agent, purpose]) => ({agent, purpose, allowed: parser.isAllowed(pageUrl, agent),
    line: parser.getMatchingLineNumber(pageUrl, agent)}));
}
