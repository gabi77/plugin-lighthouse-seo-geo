// Append trusted, already escaped renderer fragments without rebuilding the report per panel.
export function assembleReport(html,fragments){
  if(typeof html!=='string')return html;
  const position=html.lastIndexOf('</body>');
  if(position<0)return html;
  const selected=[];
  for(const fragment of fragments){
    if(!fragment?.html)continue;
    if(fragment.id){
      const marker='id="'+fragment.id+'"';
      if(html.includes(marker)||selected.some(part=>part.includes(marker)))continue;
    }
    selected.push(fragment.html);
  }
  return selected.length?html.slice(0,position)+selected.join('')+html.slice(position):html;
}
