// Escape all remote evidence before placing it in a static HTML text node.
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));

export function siteSummary(site, language) {
  const t = (fr, en) => language === 'fr' ? fr : en;
  const {summary} = site;
  const section = (title, headings, rows) => `<section><h2>${escape(title)} (${rows.length})</h2>${rows.length
    ? `<table><thead><tr>${headings.map(h => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row =>
      `<tr>${row.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : `<p>${t('Aucun constat dans cet échantillon.', 'No findings in this sample.')}</p>`}</section>`;
  const labels = {
    noindex: 'noindex', redirected: t('Redirection','Redirect'), error: t('Erreur HTTP','HTTP error'),
    'missing-return-link': t('Retour absent','Missing return link'),
    'unverified-limit': t('Limite du crawl','Crawl limit'), 'unverified-external-origin': t('Origine externe','External origin'),
    unverified: t('Non vérifié','Unverified'),
  };
  const title = t('Diagnostic inter-pages','Cross-page diagnostics');
  const source = t('Page source','Source page'), target = t('Destination','Target');
  return `<!doctype html><html lang="${language === 'fr' ? 'fr' : 'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:80rem;margin:auto;padding:2rem;color:#172639}section{overflow:auto}table{border-collapse:collapse;width:100%;font-size:.92rem}th,td{padding:.65rem;border-bottom:1px solid #cdd6df;text-align:left;vertical-align:top;overflow-wrap:anywhere;white-space:pre-line}th{background:#eef3f7}h2{font-size:1.2rem;margin-top:2rem}</style>
<h1>${title}</h1><p>${escape(site.startUrl)}</p>
<p>ⓘ ${t('Cibles découvertes','Discovered targets')}: ${summary.discoveredTargets} · ${t('Vérifiées','Verified')}: ${summary.verifiedTargets} · ${t('Non vérifiées','Unverified')}: ${summary.unverifiedTargets}</p>
${section(t('✖ Destinations en erreur','✖ Broken destinations'),[target,'HTTP',source,t('Ancres','Anchors')],site.brokenDestinations.map(x =>
  [x.target,x.status,x.occurrences.map(o=>o.source).join('\n'),x.occurrences.map(o=>o.anchors.join(', ')).join('\n')]))}
${site.entryCanonical ? `<p><strong>${t('Canonical de la page auditée','Audited page canonical')}</strong><br>${escape(site.entryCanonical.url)}<br>${escape(site.entryCanonical.observation)}</p>` : ''}
${section(t('◇ Canonical à examiner','◇ Canonicals to review'),[source,target,t('Constat','Finding'),t('Preuves','Evidence')],site.canonicalChecks.filter(x=>x.status !== 'ok' || x.targetCanonical?.some(u=>u!==x.finalUrl)).map(x =>
  [x.source,x.target,labels[x.status] || t('Cible non canonique','Non-canonical target'),[...(x.declarations || []).map(d=>d.source+' '+d.href),...(x.redirects || []).map(r=>r.status+' → '+r.to), x.httpStatus, x.finalUrl, ...(x.targetBlocking || []).map(d=>d.origin+' '+d.value), ...(x.targetCanonical || [])].filter(Boolean).join('\n')]))}
${section(t('◇ Variantes linguistiques à examiner','◇ Language variants to review'),[source,target,t('Langue','Language'),t('Constat','Finding')],site.hreflangChecks.filter(x=>x.status!=='ok' || x.targetCanonical?.some(u=>u!==x.target)).map(x =>
  [x.source,x.target,x.language,[labels[x.status],...(x.targetCanonical || [])].filter(Boolean).join('\n')]))}
${section(t('◇ Métadonnées répétées','◇ Repeated metadata'),[t('Champ','Field'),t('Valeur','Value'),'URL'],site.duplicateMetadata.map(x=>[x.field,x.value,x.urls.join('\n')]))}
<p>${t('Pages comparées pour les métadonnées','Pages compared for metadata')}: ${summary.metadataSamplePages}</p></html>`;
}
