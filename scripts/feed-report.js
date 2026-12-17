// Static report appendix: untrusted feed evidence is escaped as text only.
const esc=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function feedFragment(discovery,collection,language='fr') {
  const fr=language==='fr',t=(a,b)=>fr?a:b;
  const states={discovered:t('Déclaré','Declared'),'not-declared':t('Non déclaré','Not declared'),partial:t('Partiel','Partial'),unverified:t('Non vérifié','Unverified'),completed:t('Collecte terminée','Collection completed'),inspected:t('Inspecté','Inspected'),absent:t('Absent (HTTP)','Absent (HTTP)'),'invalid-structure':t('Structure invalide','Invalid structure')};
  const reasons={
    'outside-origin':t('Origine externe : non visitée','External origin: not visited'),
    'redirect-outside-origin-or-invalid':t('Redirection externe ou invalide','External or invalid redirect'),
    'redirect-limit':t('Limite de redirections','Redirect limit'),
    'feed-limit':t('Limite de flux','Feed limit'),
    'request-limit':t('Limite de requêtes','Request limit'),
    'time-budget':t('Budget de temps atteint','Time budget reached'),
    'request-timeout':t('Délai de requête dépassé','Request timeout'),
    'network-error':t('Erreur réseau','Network error'),
    'http-status':t('Statut HTTP','HTTP status'),
    'html-or-challenge':t('HTML ou page de protection','HTML or challenge page'),
    'transfer-size-limit':t('Limite de taille','Size limit'),
    'gzip-invalid-or-size-limit':t('Gzip invalide ou trop volumineux','Invalid or oversized gzip'),
    'unsupported-encoding':t('Encodage non pris en charge','Unsupported encoding'),
    'malformed-xml':t('XML mal formé','Malformed XML'),
    'unsupported-feed-format':t('Format de flux non pris en charge','Unsupported feed format'),
    'doctype-not-supported':t('DTD non analysée','DTD not inspected'),
    'rss-channel-count':t('Nombre de canaux RSS invalide','Invalid RSS channel count'),
    'entry-limit':t('Limite d’entrées','Entry limit'),
    'xml-depth-limit':t('Limite de profondeur XML','XML depth limit'),
    'field-limit':t('Limite de taille de champ','Field size limit'),
    'xml-size-limit':t('Limite de taille XML','XML size limit')
  };
  const state=s=>esc(states[s]||states.unverified);
  const number=n=>Number.isSafeInteger(n)&&n>=0?String(n):'—';
  const date=v=>v?esc(v):'—';
  const headers=[t('Flux déclaré','Declared feed'),t('Origine','Origin'),t('Collecte / XML','Collection / XML'),t('Entrées / doublons','Entries / duplicates'),t('Dernière publication déclarée','Latest declared publication'),t('Dernière mise à jour déclarée','Latest declared update')];
  const rows=(Array.isArray(discovery.feeds)?discovery.feeds:[]).slice(0,50).map(feed=>{
    const result=collection?.results?.find(r=>r.url===feed.url&&r.declaredFormat===feed.format);
    const i=result?.inspection;
    const dateInfo=(value,age)=>date(value)+(Number.isSafeInteger(age)&&age>=0?' ('+number(age)+' '+t('j','days')+')':'');
    const warnings=[
      result?.reason||i?.reason?esc(reasons[result?.reason||i?.reason]||t('Preuve non exploitable','Unusable evidence')):'',
      result?.formatMismatch?t('Format déclaré différent du format observé','Declared and observed formats differ'):'',
      i?.missingIdentifiers?t('Sans identifiant : ','Missing identifiers: ')+number(i.missingIdentifiers):'',
      i?.missingDates?t('Sans date : ','Missing dates: ')+number(i.missingDates):'',
      i?.invalidOrUnsupportedDates?t('Dates invalides ou non interprétées : ','Invalid or unsupported dates: ')+number(i.invalidOrUnsupportedDates):'',
      i?.futureDates?t('Dates futures : ','Future dates: ')+number(i.futureDates):''
    ].filter(Boolean);
    return '<tr><th scope="row">'+esc(feed.format)+' · '+esc(feed.title)+'<div>'+esc(feed.url)+'</div></th><td>'+ (feed.sameOrigin?t('Même origine','Same origin'):t('Externe','External'))+'</td><td>'+
      (result?state(result.status)+(result.httpStatus?' · HTTP '+number(result.httpStatus):''):t('Non visité','Not visited'))+
      (warnings.length?'<ul>'+warnings.map(w=>'<li>'+w+'</li>').join('')+'</ul>':'')+'</td><td>'+number(i?.entries)+' / '+number(i?.duplicateIdentifiers)+'</td><td>'+dateInfo(i?.newestPublication,i?.publicationAgeDays)+'</td><td>'+dateInfo(i?.newestUpdate,i?.updateAgeDays)+'</td></tr>';
  }).join('');
  const panel='<section id="feed-observation-panel" aria-labelledby="feed-observation-title" lang="'+(fr?'fr':'en')+'"><style>#feed-observation-panel{box-sizing:border-box;max-width:960px;margin:2rem auto;padding:1.25rem;border:1px solid #8794a0;border-radius:8px;background:#fff;color:#192735;font:14px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}#feed-observation-panel h2{font-size:20px;margin:0 0 .75rem}#feed-observation-panel table{width:100%;border-collapse:collapse}#feed-observation-panel th,#feed-observation-panel td{text-align:start;vertical-align:top;padding:.5rem;border-bottom:1px solid #c5ced6}#feed-observation-panel .feed-table{overflow:auto}@media(prefers-color-scheme:dark){#feed-observation-panel{background:#202a35;color:#f1f5f9}}</style>'+
    '<h2 id="feed-observation-title">'+t('GEO — Flux RSS et Atom','GEO — RSS and Atom feeds')+'</h2><p>'+t('Diagnostic complémentaire, hors score.','Complementary diagnostic, outside scoring.')+'</p>'+
    '<p>'+t('Découverte : ','Discovery: ')+state(discovery.status)+' · '+t('Déclarations répétées : ','Repeated declarations: ')+number(discovery.duplicateDeclarations)+' · '+t('Déclarations inexploitables : ','Unusable declarations: ')+number(discovery.invalidDeclarations)+'</p>'+
    '<p>'+t('Collecte réseau : ','Network collection: ')+(collection?state(collection.status)+' · '+t('Requêtes : ','Requests: ')+number(collection.requests):t('Non effectuée (Basic)','Not performed (Basic)'))+'</p>'+
    (rows?'<div class="feed-table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>'+t('Aucun flux exploitable dans la collecte.','No usable feed in the collection.')+'</p>')+
    '<p>'+t('Les dates sont déclaratives, pas une preuve de fraîcheur réelle. Aucun seuil de publication, flux obligatoire ni bénéfice de visibilité IA n’est supposé.','Dates are declarations, not proof of actual freshness. No publication threshold, mandatory feed or AI visibility benefit is assumed.')+'</p></section>';
  return panel;
}

export function embedFeedReport(html, discovery,collection,language='fr') {
  if(typeof html!=='string'||!discovery||html.includes('id="feed-observation-panel"'))return html;
  const position=html.lastIndexOf('</body>');
  if(position<0)return html;
  return html.slice(0,position)+feedFragment(discovery, collection, language)+html.slice(position);
}
