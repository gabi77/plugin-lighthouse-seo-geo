// Compare declarations, not tool execution or native WebMCP audit scores.
import {parse} from 'parse5';

const MAX_HTML_CHARS = 5_000_000;
const MAX_NODES = 100_000;
const MAX_FORMS = 100;
const MAX_NAME_CHARS = 256;
const MAX_DESCRIPTION_CHARS = 4096;
const htmlNamespace = 'http://www.w3.org/1999/xhtml';
const attr = (node,key) => node.attrs?.find(a=>a.name===key)?.value;
const nameOf = value => typeof value==='string' ? value : '';
const descriptionOf = value => typeof value==='string' ? value : '';
const add = (map,name,description) => {
  if(!name.trim())return true; // Missing names and schema validity remain native.
  if(name.length>MAX_NAME_CHARS || description.length>MAX_DESCRIPTION_CHARS)return false;
  const list=map.get(name)||[];
  list.push(description);
  map.set(name,list);
  return true;
};
const initialDeclarations = (html,getRoot=()=>parse(html)) => {
  if(typeof html!=='string')return {reason:'initial-html-unavailable'};
  if(html.length>MAX_HTML_CHARS)return {reason:'initial-html-limit'};
  const root=getRoot(), stack=[root], declarations=new Map();
  let visited=0, forms=0;
  while(stack.length){
    const node=stack.pop();
    if(++visited>MAX_NODES)return {reason:'initial-node-limit'};
    if(node.namespaceURI===htmlNamespace && node.tagName==='form'){
      const name=nameOf(attr(node,'toolname'));
      if(name.trim()){
        if(++forms>MAX_FORMS || !add(declarations,name,descriptionOf(attr(node,'tooldescription'))))
          return {reason:'initial-declaration-limit'};
      }
    }
    // Template contents and iframe documents are not traversed.
    const children=node.childNodes||[];
    for(let i=children.length-1;i>=0;i--)stack.push(children[i]);
  }
  return {declarations};
};
const renderedDeclarations = forms => {
  if(!Array.isArray(forms))return {reason:'rendered-forms-unavailable'};
  const declarations=new Map();
  let count=0;
  for(const form of forms){
    if(!form || typeof form!=='object')return {reason:'rendered-form-invalid'};
    const name=nameOf(form.webMcpToolname);
    if(!name.trim())continue;
    if(++count>MAX_FORMS || !add(declarations,name,descriptionOf(form.webMcpTooldescription)))
      return {reason:'rendered-declaration-limit'};
  }
  return {declarations};
};

// Frame identifiers are opaque: do not infer origins or authorization from them.
export function webMcpExposureContext(artifact) {
  const unknown = {status:'unverified', frameCount:null, toolsWithUnknownFrame:null, securityAnnotations:'not-collected'};
  if(artifact?.isSupported!==true || !Array.isArray(artifact.tools))return unknown;
  if(artifact.tools.length>1000)return {...unknown,reason:'tool-collection-limit'};
  const frames=new Set();
  let missing=0;
  for(const tool of artifact.tools){
    if(typeof tool?.frameId==='string' && tool.frameId.trim())frames.add(tool.frameId);
    else missing++;
  }
  return {...unknown,status:missing?'partial':artifact.tools.length?'observed':'not-applicable',
    frameCount:frames.size,toolsWithUnknownFrame:missing};
}

export function webMcpDeclarationDrift(artifacts={}, {getRoot}={}) {
  const support=artifacts?.WebMCP?.isSupported;
  const report={schemaVersion:1,scope:'initial-html-vs-lighthouse-inputs',status:'unverified',
    browserWebMcpSupported:typeof support==='boolean'?support:null,
    toolExecutionPerformed:false,changes:[],ambiguousNames:0,
    exposureContext:webMcpExposureContext(artifacts?.WebMCP)};
  const initial=initialDeclarations(artifacts?.MainDocumentContent,getRoot);
  const rendered=renderedDeclarations(artifacts?.Inputs?.forms);
  if(initial.reason || rendered.reason)return {...report,reasons:[initial.reason,rendered.reason].filter(Boolean)};
  const names=new Set([...initial.declarations.keys(),...rendered.declarations.keys()]);
  for(const name of names){
    const before=initial.declarations.get(name)||[],after=rendered.declarations.get(name)||[];
    // Multiple occurrences cannot establish a one-to-one mapping.
    if(before.length>1 || after.length>1){report.ambiguousNames++;continue;}
    if(!before.length)report.changes.push({name,kind:'rendered-only'});
    else if(!after.length)report.changes.push({name,kind:'initial-only'});
    else if(before[0]!==after[0])report.changes.push({name,kind:'description-different'});
  }
  report.status=report.ambiguousNames?'partial':names.size?'compared':'not-applicable';
  return report;
}
