// Fixed presentation attributes; page evidence enters SVG text nodes only.
const xml = value => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu, '')
  .replace(/[&<>"']/gu, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[c]));
const palettes = {
  html: ['#e4f0ff', '#194a89'], json: ['#eee9fa', '#5c3b82'], dom: ['#dcf3ec', '#146449'],
  lcp: ['#fff0cf', '#775100'], missing: ['#f6ece6', '#824729'],
};
const neutral = ['#e9edf2', '#38465b'];

export function timelineSvg(audit, language, nativeLcp) {
  const rows = audit?.details?.items;
  if (!rows?.length) return null;
  const fr = language === 'fr';
  const title = fr ? 'Chronologie du contenu' : 'Content timeline';
  const hint = fr ? 'Sélectionner une étape pour lire sa preuve.'
    : 'Select a step to read its evidence.';
  const field = rows[0].profile === 'product' ? 'price' : 'intro';
  const firstText = rows.find(r => r.field === field && r.kind === 'dom');
  const initial = rows.find(r => r.field === field && ['html', 'json'].includes(r.kind));
  const comparable = Number.isFinite(firstText?.time) && Number.isFinite(initial?.time);
  const delay = comparable ? firstText.time - initial.time : null;
  const highlight = delay >= 0 && delay !== null
    ? firstText.name + ' · +' + delay.toLocaleString(fr ? 'fr-FR' : 'en-US') + (fr ? ' ms après réception du HTML' : ' ms after HTML response end') : '';
  const missing = rows.filter(row => row.kind === 'missing').map(row => row.name).filter(Boolean);
  const summaryLines = [audit.displayValue];
  if (missing.length) summaryLines.push((fr ? 'Non observés pendant la collecte · ' : 'Not observed during collection · ') + missing.join(', '));
  if (highlight) summaryLines.push(highlight);
  const offset = 18 + summaryLines.length * 22;
  const height = 120 + rows.length * 54 + offset;
  const metric = Number.isFinite(nativeLcp?.numericValue)
    ? (fr ? 'LCP Lighthouse (1ᵉʳ passage) · ' : 'Lighthouse LCP (first load) · ') + Math.round(nativeLcp.numericValue).toLocaleString(fr ? 'fr-FR' : 'en-US') + ' ms'
    : (fr ? 'LCP non mesuré' : 'LCP not measured');

  const events = rows.map((r, index) => {
    const y = 107 + offset + index * 54;
    const [pale, ink] = palettes[r.kind] || neutral;
    const time = Number.isFinite(r.time) ? r.time.toLocaleString(fr ? 'fr-FR' : 'en-US') + ' ms' : '—';
    const heading = [r.name, r.event].filter(Boolean).join(' · ');
    const detail = [r.proof, r.value].filter(Boolean).join(' · ');
    const id = 'geo-step-' + (index + 1);
    const shape = r.kind === 'lcp' ? '<path d="M97 -7l7 7-7 7-7-7z"/>' :
      ['html', 'json'].includes(r.kind) ? '<rect x="92" y="-5" width="10" height="10" rx="2"/>' : '<circle cx="97" cy="0" r="5"/>';
    return `<a id="${id}" href="#${id}" role="link" aria-label="${xml([time, heading, detail].filter(Boolean).join(', '))}">
      <title>${xml([heading, detail].filter(Boolean).join(' · '))}</title>
      <g transform="translate(0 ${y})">
        <rect class="row" x="8" y="-2" width="504" height="50" rx="8" fill="${index % 2 ? '#f6f8fb' : '#fff'}"/>
        <path d="M97 -2v50" stroke="#bcc9d5"/>
        <text class="time" x="81" y="27" text-anchor="end">${xml(time)}</text>
        <g transform="translate(0 22)" fill="${ink}" stroke="${pale}" stroke-width="2">${shape}</g>
        <g clip-path="url(#geo-clip)"><text x="119" y="${r.value ? 19 : 24}" fill="${ink}" font-weight="650">${xml(heading)}</text>
        <text x="119" y="38" class="summary">${xml(r.value)}</text>
        <text x="119" y="38" class="proof">${xml(r.proof || r.value)}</text></g>
      </g></a>`;
  }).join('\n');
  return `<svg class="geo-timeline" xmlns="http://www.w3.org/2000/svg" role="group" aria-labelledby="geo-title geo-desc" viewBox="0 0 520 ${height}" width="520" height="${height}" style="max-width:100%;height:auto" lang="${fr ? 'fr' : 'en'}">
    <title id="geo-title">${xml(title)}</title><desc id="geo-desc">${xml(hint)}</desc>
    <defs><clipPath id="geo-clip"><rect x="116" y="0" width="384" height="46"/></clipPath></defs>
    <style>.geo-timeline text{font-family:system-ui,sans-serif;font-size:15px}.geo-timeline .time{font-size:13px;fill:#35465a;font-variant-numeric:tabular-nums}.geo-timeline .summary,.geo-timeline .proof{font-size:13px;fill:#42536a}.geo-timeline .proof{display:none}.geo-timeline a:target .proof,.geo-timeline a:focus .proof{display:inline}.geo-timeline a:target .summary,.geo-timeline a:focus .summary{display:none}.geo-timeline a:target .row,.geo-timeline a:focus .row{stroke:#365d85;stroke-width:2}.geo-timeline a:hover .row{fill:#edf3f8}</style>
    <rect width="520" height="${height}" rx="14" fill="white"/>
    <path d="M14 0h492q14 0 14 14v76H0V14Q0 0 14 0" fill="#132d42"/>
    <text x="20" y="22" fill="#a5dbce" style="font-size:12px;font-weight:700;letter-spacing:1px">GEO · ${fr ? 'PASSAGE 2' : 'LOAD 2'}</text>
    <text x="19" y="51" fill="white" style="font-size:24px;font-weight:650">${xml(title)}</text>
    <text x="20" y="74" fill="#dbe7ee" style="font-size:13px">${xml(hint)}</text>
${nativeLcp ? `<text x="500" y="23" text-anchor="end" fill="#ffe6ad" style="font-size:13px">${xml(metric)}</text>` : ''}
    <rect x="8" y="99" width="504" height="${offset - 4}" rx="8" fill="#e3f3ef"/>
    ${summaryLines.map((line, index) => `<text x="20" y="${122 + index * 22}" fill="#175e4c" style="font-size:${index ? 13 : 16}px;font-weight:${index ? 500 : 650}">${xml(line)}</text>`).join('\n')}
    ${events}</svg>`;
}

function fieldTable(audit, language) {
  const fr = language === 'fr';
  const rows = audit.details.items;
  const names = new Map(rows.filter(r => r.field).map(r => [r.field, r.name]));
  const fallback = fr ? 'Non repéré' : 'Not identified';
  const titles = [fr ? 'Champ' : 'Field', fr ? 'HTML initial' : 'Initial HTML', 'JSON-LD', fr ? 'Texte visible' : 'Visible text'];
  const body = Array.from(names, ([field, name]) => {
    const cells = ['html', 'json', 'dom'].map(kind => {
      const match = rows.find(r => r.field === field && r.kind === kind);
      const unverified = kind === 'dom' && rows.some(r => r.field === field && r.kind === 'unverified');
      const missing = unverified ? (fr ? 'Collecte indisponible' : 'Observation unavailable') : fallback;
      return '<td>' + xml(match?.value || missing) + '</td>';
    });
    return '<tr><th scope="row">' + xml(name) + '</th>' + cells.join('') + '</tr>';
  });
  return `<details class="geo-field-table"><summary>${fr ? 'Comparer les champs par source' : 'Compare fields by source'}</summary>
    <style>.geo-field-table{margin:1em 0;overflow:auto}.geo-field-table summary{cursor:pointer;font-weight:600}
    .geo-field-table table{width:100%;border-collapse:collapse}.geo-field-table th,.geo-field-table td{padding:.5em;text-align:start;border-bottom:1px solid #aebac6;overflow-wrap:anywhere}</style>
    <table><thead><tr>${titles.map(t => '<th scope="col">' + t + '</th>').join('')}</tr></thead><tbody>${body.join('')}</tbody></table></details>`;
}

export function embedTimeline(html, svg, audit, language) {
  // The standalone Lighthouse renderer has built its audit table before this script runs.
  // Insert the figure above the evidence table, keeping the native audit and score intact.
  const position = html.lastIndexOf('</body>');
  if (position < 0) return html;
  const mount = `<template id="geo-timeline-figure">${svg}${fieldTable(audit, language)}</template><script>
  (() => {
    const template = document.getElementById('geo-timeline-figure');
    const table = document.querySelector('#geo-field-timeline .lh-details');
    if (table) table.before(template.content.cloneNode(true));
    template.remove();
  })();
  </script>`;
  return html.slice(0, position) + mount + html.slice(position);
}
