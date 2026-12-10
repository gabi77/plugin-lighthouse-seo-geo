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
    'http-error':t('Erreur HTTP','HTTP error'), redirect:t('Redirection','Redirect'), 'robots-block':t('Exploration bloquée','Crawling blocked'),
    'canonical-other':t('Autre canonical','Different canonical'), mismatch:t('Écart','Mismatch'), consistent:t('Cohérent','Consistent'),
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
${site.sitemapCoverage?.available ? `<p>${t('Sitemap · URL déclarées dans les fichiers lus','Sitemap · URLs declared in parsed files')}: ${site.sitemapCoverage.declared} · HTTP: ${site.sitemapCoverage.attempted} · HTML: ${site.sitemapCoverage.htmlChecked}</p>` : ''}
${site.sitemapCoverage?.available ? section('Sitemap → HTTP → canonical → robots',['URL','HTTP','Canonical','Robots',t('Constat','Finding')],site.sitemapChecks.map(p=>
  [p.url,[...p.redirects.map(r=>r.status+' → '+r.to),p.status].join('\n'),p.canonical.join('\n'),[...p.directives.map(d=>d.origin+' '+d.value),
  'Googlebot: '+(p.finalCrawlAllowed ?? '?')].join('\n'),p.codes.map(code=>labels[code] || code).join(', ') || t('Aucun écart observé','No observed mismatch')])) : ''}
${section(t('Pagination · liens HTML','Pagination · HTML links'),[source,target,'Canonical',t('Nouveaux produits identifiés','New product IDs')],site.pagination.map(p=>[p.source,p.target,p.canonical.join('\n'),(p.newProductIds?.length === 0 ? '0' : p.newProductIds?.join('\n')) ?? t('Non vérifié','Unverified')]))}
${section(t('Boutons sans lien de pagination reconnu','Buttons without a recognized pagination link'),['URL',t('Libellé','Label')],site.loadMoreControls.map(p=>[p.url,p.labels.join(', ')]))}
${site.assessments.some(p=>p.rule) ? section(t('Intentions déclarées','Declared intents'),['URL',t('Préfixe','Prefix'),'Indexable',t('Résultat','Result')],site.assessments.filter(p=>p.rule).map(p=>[p.url,p.rule.pathPrefix,p.rule.indexable,labels[p.intent] || p.intent])) : ''}
${site.comparison ? section(t('Changements observés','Observed changes'),['URL',t('Champ','Field'),t('Avant','Before'),t('Après','After')],site.comparison.changes.map(c=>[c.url,c.field,JSON.stringify(c.before),JSON.stringify(c.after)])) + `<p>${t('URL non recomparées','URLs not compared')}: ${site.comparison.unverified.length}</p>` : ''}
${section(t('✖ Destinations en erreur','✖ Broken destinations'),[target,'HTTP',source,t('Ancres','Anchors')],site.brokenDestinations.map(x =>
  [x.target,x.status,x.occurrences.map(o=>o.source).join('\n'),x.occurrences.map(o=>o.anchors.join(', ')).join('\n')]))}
${site.entryCanonical ? `<p><strong>${t('Canonical de la page auditée','Audited page canonical')}</strong><br>${escape(site.entryCanonical.url)}<br>${escape(site.entryCanonical.observation)}</p>` : ''}
${section(t('◇ Canonical à examiner','◇ Canonicals to review'),[source,target,t('Constat','Finding'),t('Preuves','Evidence')],site.canonicalChecks.filter(x=>x.status !== 'ok' || x.targetCanonical?.some(u=>u!==x.finalUrl)).map(x =>
  [x.source,x.target,labels[x.status] || t('Cible non canonique','Non-canonical target'),[...(x.declarations || []).map(d=>d.source+' '+d.href),...(x.redirects || []).map(r=>r.status+' → '+r.to), x.httpStatus, x.finalUrl, ...(x.targetBlocking || []).map(d=>d.origin+' '+d.value), ...(x.targetCanonical || [])].filter(Boolean).join('\n')]))}
${section(t('◇ Variantes linguistiques à examiner','◇ Language variants to review'),[source,target,t('Langue','Language'),t('Constat','Finding')],site.hreflangChecks.filter(x=>x.status!=='ok' || x.targetCanonical?.some(u=>u!==x.target)).map(x =>
  [x.source,x.target,x.language,[labels[x.status],...(x.targetCanonical || [])].filter(Boolean).join('\n')]))}
${site.siteRelations ? section(t('◇ Chaînes et cycles canonical','◇ Canonical chains and cycles'),[source,t('Chemin observé','Observed path'),t('Terminaison','Termination')],site.siteRelations.canonicalPaths.map(x=>[x.source,x.path.join(' → '),({'cycle':t('Cycle','Cycle'),'self-terminal':t('Canonical propre','Self canonical'),'unverified':t('Suite non vérifiée','Unverified continuation'),'external':t('Origine externe','External origin'),'ambiguous-declaration':t('Déclaration ambiguë','Ambiguous declaration'),'no-terminal-declaration':t('Sans déclaration finale','No terminal declaration')}[x.status]||x.status)])) : ''}
${site.siteRelations ? section(t('◇ Affectations hreflang à examiner','◇ Hreflang assignments to review'),[source,target,t('Langue','Language'),t('Preuves','Evidence')],site.siteRelations.languageDifferences.map(x=>[x.source,x.target||'',x.language,(x.targets||[x.sourceAssignment,x.targetAssignment]).join('\n')])) : ''}
${site.siteRelations ? '<p>'+t('Couverture des relations : ','Relation coverage: ')+escape(site.siteRelations.coverage.pagesObserved)+' · '+t('Pages ambiguës : ','Ambiguous pages: ')+escape(site.siteRelations.coverage.ambiguousPages)+' · '+t('Pages hreflang limitées : ','Hreflang-limited pages: ')+escape(site.siteRelations.coverage.alternateLimitedPages)+(site.siteRelations.coverage.findingsLimited?' · '+t('Limite de constats atteinte','Finding limit reached'):'')+'</p>' : ''}
${site.comparison?.metadataComparisonAvailable===false?'<p>'+t('Métadonnées historiques indisponibles.','Historical metadata unavailable.')+'</p>':site.comparison?.metadataUnverified?'<p>'+t('Métadonnées non recomparées : ','Metadata not compared: ')+escape(site.comparison.metadataUnverified.length)+'</p>':''}
${site.feedCoverage ? '<p>'+t('Échantillon RSS/Atom : ','RSS/Atom sample: ')+escape(site.feedCoverage.sampledLinks)+' · '+t('Présences sitemap observées : ','Observed sitemap matches: ')+escape(site.feedCoverage.sitemapSampleMatches)+' · '+t('Correspondances crawl : ','Crawl matches: ')+escape(site.feedCoverage.crawlMatches)+(site.feedCoverage.status==='unverified'?' · '+t('Non vérifié','Unverified'):site.feedCoverage.status==='partial'?' · '+t('Partiel','Partial'):'')+'</p>' : ''}
${site.feedCoverage ? section(t('◇ Concordance flux / sitemap / crawl','◇ Feed / sitemap / crawl correspondence'),['URL',t('Flux','Feed'),'Sitemap','HTTP','Canonical'],site.feedCoverage.rows.map(x=>[x.url,x.feeds.join('\n'),x.sitemapEvidence==='observed-in-sample'?x.sitemaps.join('\n'):t('Non vérifié','Unverified'),x.httpStatus??t('Non vérifié','Unverified'),x.canonical?.join('\n')??t('Non vérifié','Unverified')])) : ''}
${site.feedCoverage ? '<p>'+t('Une absence dans les échantillons ne prouve pas une absence du sitemap ou du site.','Absence from the samples does not prove absence from the sitemap or site.')+'</p>' : ''}
${section(t('◇ Métadonnées répétées','◇ Repeated metadata'),[t('Champ','Field'),t('Valeur','Value'),'URL'],site.duplicateMetadata.map(x=>[x.field,x.value,x.urls.join('\n')]))}
<p>${t('Pages comparées pour les métadonnées','Pages compared for metadata')}: ${summary.metadataSamplePages}</p>
${site.editorialEntityCoverage ? '<p>'+t('Entités : pages observées','Entities: observed pages')+': '+escape(site.editorialEntityCoverage.pagesObserved)+' · '+t('Pages partielles','Partial pages')+': '+escape(site.editorialEntityCoverage.pagesPartial)+' · '+t('Contextes non interprétés','Uninterpreted contexts')+': '+escape(site.editorialEntityCoverage.unsupportedContextRecords)+' · '+t('Identifiants répétés','Repeated identifiers')+': '+escape(site.editorialEntityCoverage.repeatedIdentifiers)+(site.editorialEntityCoverage.comparisonLimited?' · '+t('Limite de comparaison atteinte','Comparison limit reached'):'')+'</p>' : ''}
${section(t('◇ Identités éditoriales à examiner','◇ Editorial identities to review'),['@id',t('Écarts déclarés','Declared differences'),t('Pages et preuves','Pages and evidence')],(site.entityConflicts||[]).map(x=>[x.id,(x.reasons||[]).map(reason=>({
'name-difference':t('Noms différents','Different names'),
'disjoint-type-declarations':t('Types déclarés disjoints','Disjoint declared types'),
'person-organization-reference':t('Personne et organisation','Person and organization'),
'disjoint-sameAs-declarations':t('Profils sameAs disjoints','Disjoint sameAs profiles'),
'disjoint-author-references':t('Références auteur disjointes','Disjoint author references'),
'disjoint-publisher-references':t('Références éditeur disjointes','Disjoint publisher references')
}[reason]||reason)).join('\n'),x.occurrences.map(o=>[o.url,o.name,o.types.join(', '),...(o.sameAs||[]),...(o.authorIds||[]),...(o.publisherIds||[])].filter(Boolean).join(' · ')).join('\n')]))}
<p>${t('Les écarts sont des indices à examiner : variantes linguistiques, profils complémentaires et co-auteurs peuvent être légitimes.','Differences warrant review: language variants, complementary profiles and co-authors may be legitimate.')}</p>
${section(t('◇ Contenus similaires','◇ Similar content'),[t('Page A','Page A'),t('Page B','Page B'),t('Similarité locale','Local similarity')],(site.contentSimilarity||[]).filter(x=>x.review).map(x=>[x.urlA,x.urlB,x.similarity]))}
</html>`;
}
