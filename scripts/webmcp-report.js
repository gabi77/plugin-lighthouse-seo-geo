// Page-supplied evidence is escaped and only inserted as text; no executable code.
const escapeHtml = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]/g,' ')
  .replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function webMcpFragment(observation, language='fr') {
  const fr=language==='fr';
  const t=(a,b)=>fr?a:b;
  const labels={
    compared:t('Comparaison effectuée','Comparison completed'),
    partial:t('Comparaison partielle','Partial comparison'),
    unverified:t('Non vérifié','Unverified'),
    'not-applicable':t('Aucune déclaration nommée observée','No named declaration observed'),
    'initial-only':t('HTML initial uniquement','Initial HTML only'),
    'rendered-only':t('Formulaires collectés uniquement','Collected forms only'),
    'description-different':t('Description différente','Different description'),
    observed:t('Observé','Observed'),
  };
  const reasons={
    'initial-html-unavailable':t('HTML initial indisponible','Initial HTML unavailable'),
    'initial-html-limit':t('Limite de taille du HTML atteinte','HTML size limit reached'),
    'initial-node-limit':t('Limite de nœuds atteinte','Node limit reached'),
    'initial-declaration-limit':t('Limite des déclarations initiales atteinte','Initial declaration limit reached'),
    'rendered-forms-unavailable':t('Formulaires collectés indisponibles','Collected forms unavailable'),
    'rendered-form-invalid':t('Artefact formulaire non interprété','Uninterpreted form artifact'),
    'rendered-declaration-limit':t('Limite des déclarations collectées atteinte','Collected declaration limit reached'),
    'tool-collection-limit':t('Limite de collecte des outils atteinte','Tool collection limit reached'),
  };
  const text=(code,map=labels)=>escapeHtml(map[code]||t('Non vérifié','Unverified'));
  const count=n=>Number.isSafeInteger(n)&&n>=0?String(n):'—';
  const support=observation.browserWebMcpSupported===true?t('Oui','Yes'):
    observation.browserWebMcpSupported===false?t('Non','No'):t('Non vérifié','Unverified');
  const context=observation.exposureContext||{};
  const rows=(Array.isArray(observation.changes)?observation.changes:[]).slice(0,200).map(change=>
    '<tr><th scope="row">'+escapeHtml(change?.name)+'</th><td>'+text(change?.kind)+'</td></tr>').join('');
  const notices=(Array.isArray(observation.reasons)?observation.reasons:[]).slice(0,10)
    .map(reason=>'<li>'+text(reason,reasons)+'</li>').join('');
  const summary=rows?
    '<table><thead><tr><th scope="col">'+t('Nom déclaré','Declared name')+'</th><th scope="col">'+t('Différence observée','Observed difference')+'</th></tr></thead><tbody>'+rows+'</tbody></table>':
    '<p>'+((observation.status==='compared'||observation.status==='partial')?t('Aucune différence parmi les noms comparables.','No differences among comparable names.'):t('Aucune comparaison exploitable.','No usable comparison.'))+'</p>';
  const panel='<section id="webmcp-observation-panel" aria-labelledby="webmcp-observation-title" lang="'+(fr?'fr':'en')+'">'+
    '<style>#webmcp-observation-panel{box-sizing:border-box;max-width:960px;margin:2rem auto;padding:1.25rem;border:1px solid #8794a0;border-radius:8px;background:#fff;color:#192735;font:14px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}#webmcp-observation-panel h2{font-size:20px;margin:0 0 .75rem}#webmcp-observation-panel table{width:100%;border-collapse:collapse}#webmcp-observation-panel th,#webmcp-observation-panel td{text-align:start;padding:.5rem;border-bottom:1px solid #c5ced6}#webmcp-observation-panel summary{cursor:pointer;font-weight:600}@media(prefers-color-scheme:dark){#webmcp-observation-panel{background:#202a35;color:#f1f5f9}}</style>'+
    '<h2 id="webmcp-observation-title">'+t('WebMCP — observation complémentaire','WebMCP — complementary observation')+'</h2>'+
    '<p>'+t('Hors score Lighthouse. Aucun outil exécuté.','Outside Lighthouse scoring. No tools executed.')+'</p>'+
    '<dl><dt>'+t('État de la comparaison','Comparison status')+'</dt><dd>'+text(observation.status)+'</dd>'+
    '<dt>'+t('Support navigateur observé','Observed browser support')+'</dt><dd>'+support+'</dd>'+
    '<dt>'+t('Noms ambigus','Ambiguous names')+'</dt><dd>'+count(observation.ambiguousNames)+'</dd>'+
    '<dt>'+t('Contexte des outils enregistrés','Registered tool context')+'</dt><dd>'+text(context.status)+'</dd>'+
    '<dt>'+t('Frames distinctes observées','Distinct observed frames')+'</dt><dd>'+count(context.frameCount)+'</dd>'+
    '<dt>'+t('Outils sans frame identifiable','Tools without identifiable frame')+'</dt><dd>'+count(context.toolsWithUnknownFrame)+'</dd>'+
    '<dt>'+t('Annotations de sécurité','Security annotations')+'</dt><dd>'+t('Non collectées dans l’artefact WebMCP','Not collected in the WebMCP artifact')+'</dd></dl>'+
    (context.reason?'<p>'+text(context.reason,reasons)+'</p>':'')+(notices?'<ul>'+notices+'</ul>':'')+
    '<details open><summary>'+t('Différences de déclaration','Declaration differences')+'</summary>'+summary+'</details>'+
    '<p>'+t('Les différences de collecte ne prouvent ni un défaut JavaScript ni un défaut WebMCP. Une frame distincte ne prouve pas une origine distincte ou un défaut d’autorisation. La collecte native déduplique les outils par nom.','Collection differences do not prove a JavaScript or WebMCP defect. A distinct frame does not establish a distinct origin or an authorization defect. Native collection deduplicates tools by name.')+'</p></section>';
  return panel;
}

export function embedWebMcpObservation(html, observation, language='fr') {
  if(typeof html!=='string'||!observation||html.includes('id="webmcp-observation-panel"'))return html;
  const position=html.lastIndexOf('</body>');
  if(position<0)return html;
  return html.slice(0,position)+webMcpFragment(observation, language)+html.slice(position);
}
