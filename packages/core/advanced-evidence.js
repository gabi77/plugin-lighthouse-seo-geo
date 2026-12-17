// Bounded, evidence-only comparisons. Never expand remote contexts or infer identity from names.
import {documentModel,modelForAudit,types,clean,text} from './document.js';
import {questionSections,questionMarkup} from './aeo.js';
import {feedDate} from './feed-inspection.js';
const MAX=100,MAX_HTML=5_000_000,MAX_JSON=500_000,MAX_RECORDS=2000;
const fields=['name','headline','sku','price','priceCurrency','availability','datePublished','dateModified','author','publisher','reviewCount','ratingValue','isVariantOf'];
const norm=value=>clean(value).normalize('NFKC').toLowerCase();
const url=(value,base)=>{if(typeof value!=='string'||!value.trim()||value.length>4096)return null;try{const u=new URL(value,base);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
const scalar=v=>typeof v==='string'&&v.length<=2048||typeof v==='number'&&Number.isFinite(v)?String(v):null;
const knownContext=c=>typeof c==='string'&&/^https?:\/\/schema\.org\/?$/.test(c)||c&&typeof c==='object'&&!Array.isArray(c)&&Object.keys(c).length===1&&typeof c['@vocab']==='string'&&/^https?:\/\/schema\.org\/?$/.test(c['@vocab']);
const array=v=>v==null?[]:Array.isArray(v)?v:[v];
const set=v=>[...new Set(v)].sort();
const normalizedField=(key,value,base)=>{
  if(['author','publisher','isVariantOf'].includes(key)){
    const vals=array(value);if(!vals.length||vals.length>30)return null;
    const ids=vals.map(x=>url(x?.['@id'],base));return ids.every(Boolean)?set(ids):null;
  }
  return scalar(value);
};
function structured(scripts,base,limited=false){
  const map=new Map();let total=0,visited=0,unsupported=0,unidentified=0,invalid=0;
  if(!Array.isArray(scripts))return {map,complete:false,invalid:0,unsupported:0,unidentified:0};
  if(scripts.length>MAX)limited=true;
  loop:for(const script of scripts.slice(0,MAX)){
    if(typeof script!=='string'||(total+=script.length)>MAX_JSON){limited=true;break;}
    let parsed;try{parsed=JSON.parse(script);}catch{invalid++;continue;}
    const stack=[{value:parsed,context:false,depth:0}];
    while(stack.length){
      const {value,context,depth}=stack.pop();
      if(++visited>MAX_RECORDS||depth>64){limited=true;break loop;}
      if(!value||typeof value!=='object')continue;
      if(Array.isArray(value)){for(const child of value){if(stack.length>=MAX_RECORDS){limited=true;break loop;}stack.push({value:child,context,depth:depth+1});}continue;}
      const schema=Object.hasOwn(value,'@context')?knownContext(value['@context']):context;
      if(value['@type']){
        if(!schema)unsupported++;
        else{
          const id=url(value['@id'],base);
          if(!id)unidentified++;
          else{
            const row={id,types:set(types(value).filter(t=>t.length<=100)),present:fields.filter(field=>Object.hasOwn(value,field))};
            // Only a single inline aggregate rating with no overriding context is comparable.
            const rating=value.aggregateRating;
            if(row.types.includes('Product')&&rating&&typeof rating==='object'&&!Array.isArray(rating)&&!Object.hasOwn(rating,'@context')&&types(rating).includes('AggregateRating')){
              row.aggregateRating={ratingValue:scalar(rating.ratingValue),reviewCount:scalar(rating.reviewCount)};
            }
            if(row.types.includes('ProductGroup')){
              const variants=array(value.hasVariant);
              if(variants.length&&variants.length<=50){const refs=variants.map(v=>url(v?.['@id'],base));if(refs.every(Boolean))row.variantIds=set(refs);}
            }
            for(const field of fields){const v=normalizedField(field,value[field],base);if(v!==null)row[field]=v;}
            if(!map.has(id))map.set(id,[]);
            map.get(id).push(row);
          }
        }
      }
      for(const [key,child] of Object.entries(value))if(key!=='@context'&&child&&typeof child==='object'){
        if(stack.length>=MAX_RECORDS){limited=true;break loop;}
        stack.push({value:child,context:schema,depth:depth+1});
      }
    }
  }
  return {map,complete:!limited&&!invalid&&!unsupported,invalid,unsupported,unidentified};
}
const coverage=s=>({complete:s.complete,invalid:s.invalid,unsupported:s.unsupported,unidentified:s.unidentified,identified:s.map.size});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const push=(arr,row)=>{if(arr.length<MAX)arr.push(row);};
const containsNormalized=(h,n)=>{
  if(!n)return false;
  const word=c=>/[\p{L}\p{N}\p{M}]/u.test(c||'');
  for(let i=h.indexOf(n);i!==-1;i=h.indexOf(n,i+1)){
    if((!word(n[0])||!word(h[i-1]))&&(!word(n.at(-1))||!word(h[i+n.length])))return true;
  }
  return false;
};
const passage=(hay,needle)=>containsNormalized(norm(hay),norm(needle));
const exactDate=v=>typeof v==='string'?feedDate(v,'iso'):null;
const safeDestination=(v,base)=>{const a=url(v,base);if(!a)return null;const u=new URL(a);u.search='';u.hash='';return u.href;};
export function analyzeAdvancedEvidence(html,pageUrl,rendered,{artifacts}={}){
  const report={schemaVersion:1,status:'unverified',structured:{status:'unverified',rows:[]},commercial:{status:'unverified',rows:[]},answers:{status:'unverified',rows:[]},dates:{status:'unverified',rows:[]},formContext:{status:'unverified',rows:[]},contentFields:{status:'unverified',rows:[]}};
  const ev=rendered?.evidence;
  if(!ev||typeof html!=='string'||html.length>MAX_HTML||rendered.url!==pageUrl)return report;
  let m;try{m=artifacts?.URL?.finalDisplayedUrl===pageUrl&&artifacts.MainDocumentContent===html?modelForAudit(artifacts):documentModel(html,pageUrl);}catch{return report;}
  const initial=structured(m.all('script').filter(n=>n.attrs?.some(a=>a.name==='type'&&a.value.trim().toLowerCase()==='application/ld+json')).map(n=>(n.childNodes||[]).map(x=>x.value||'').join('')),m.baseUrl);
  const final=structured(ev.jsonld,ev.baseUrl,ev.jsonldLimited);
  report.structured={status:initial.complete&&final.complete?'compared':'partial',initial:coverage(initial),rendered:coverage(final),rows:[],limited:false};
  for(const id of new Set([...initial.map.keys(),...final.map.keys()])){
    const a=initial.map.get(id)||[],b=final.map.get(id)||[];
    if(a.length>1||b.length>1){push(report.structured.rows,{id,kind:'ambiguous-id'});continue;}
    if(!a.length||!b.length){
      if(initial.complete&&final.complete)push(report.structured.rows,{id,kind:a.length?'initial-only':'rendered-only'});
      continue;
    }
    for(const field of ['types',...fields]){
      if(a[0][field]==null||b[0][field]==null){
        if(initial.complete&&final.complete&&field!=='types'){
          if(a[0][field]!=null&&!b[0].present.includes(field))push(report.structured.rows,{id,kind:'field-removed',field,before:a[0][field]});
          if(b[0][field]!=null&&!a[0].present.includes(field))push(report.structured.rows,{id,kind:'field-added',field,after:b[0][field]});
        }
        continue;
      }
      if(!same(a[0][field],b[0][field]))push(report.structured.rows,{id,kind:'value-difference',field,before:a[0][field],after:b[0][field]});
    }
  }
  report.structured.limited=report.structured.rows.length===MAX;
  if(report.structured.limited)report.structured.status='partial';
  const contentFields=report.contentFields;
  const main=m.all('main')[0]||m.nodes.find(n=>n.attrs?.some(a=>a.name==='role'&&a.value==='main'));
  const initialText=main?clean(text(main)):m.bodyText;
  if(typeof rendered.text==='string'&&initialText.length<=200000&&!ev.visibleTextLimited&&final.complete){
    contentFields.status='compared';
    // Normalize each document once, not once per candidate field.
    const sourceText=norm(initialText),finalText=norm(rendered.text);
    let examinedFields=0;
    contentLoop: for(const [id,records] of final.map){
      if(records.length!==1)continue;
      for(const field of ['name','headline','sku']){
        const v=records[0][field];
        if(typeof v!=='string'||v.length<4||v.length>300)continue;
        if(++examinedFields>300){contentFields.status='partial';break contentLoop;}
        const candidate=norm(v);
        if(containsNormalized(finalText,candidate)&&!containsNormalized(sourceText,candidate))
          push(contentFields.rows,{id,field,value:v,kind:'rendered-text-match-only'});
      }
    }
    if(contentFields.rows.length===MAX)contentFields.status='partial';
  }
  const commercial=report.commercial;
  commercial.status=Array.isArray(rendered.visibleOffers)&&final.complete?'compared':'partial';
  const visible=rendered.visibleOffers||[];
  const byId=new Map();
  for(const o of visible){const id=url(o.id,ev.baseUrl);if(!id)continue;if(!byId.has(id))byId.set(id,[]);byId.get(id).push(o);}
  for(const [id,records] of final.map){
    if(records.length!==1||!records[0].types.includes('Offer')||byId.get(id)?.length!==1)continue;
    const o=records[0],v=byId.get(id)[0];
    // The existing metadata-drift audit owns initial JSON-LD vs visible price/currency.
    // These are rendered JSON-LD vs visible values; price/currency only when initial value differs or is absent.
    for(const [field,visibleField] of [['price','price'],['priceCurrency','currency'],['sku','sku'],['availability','availability']]){
      if(o[field]==null||!scalar(v[visibleField]))continue;
      if(['price','priceCurrency'].includes(field)&&initial.map.get(id)?.length===1&&initial.map.get(id)[0][field]===o[field])continue;
      let a=o[field],b=v[visibleField];
      if(field==='price'){if(!/^\d+(?:[.,]\d+)?$/.test(a)||!/^\d+(?:[.,]\d+)?$/.test(b))continue;a=Number(a.replace(',','.'));b=Number(b.replace(',','.'));}
      if(field==='priceCurrency'&&(!/^[A-Z]{3}$/.test(a)||!/^[A-Z]{3}$/.test(b)))continue;
      if(field==='availability'){
        const token=x=>/^(?:https?:\/\/schema\.org\/)?(InStock|OutOfStock|PreOrder|BackOrder|LimitedAvailability|Discontinued|SoldOut|OnlineOnly|InStoreOnly|PreSale|Reserved)$/.exec(x)?.[1];
        a=token(a);b=token(b);if(!a||!b)continue;
      }
      push(commercial.rows,{id,field,declared:a,visible:b,kind:a===b?'match':'value-difference'});
    }
  }
  if(commercial.rows.length===MAX)commercial.status='partial';
  // Match product-specific visible fields by unique explicit identifier.
  const productEvidence={status:Array.isArray(ev.products)&&!ev.productsLimited&&final.complete?'compared':'partial',rows:[],variantRelations:[]};
  const products=new Map();
  for(const p of ev.products||[]){const id=url(p.id,ev.baseUrl);if(!id)continue;if(!products.has(id))products.set(id,[]);products.get(id).push(p);}
  for(const [id,records] of final.map){
    if(records.length!==1)continue;
    const record=records[0];
    if(record.types.includes('Product')&&products.get(id)?.length===1){
      const visible=products.get(id)[0];
      for(const field of ['sku','ratingValue','reviewCount']){
        const a=field==='sku'?record.sku:record.aggregateRating?.[field],b=visible[field];
        if(a==null||!scalar(b))continue;
        let equal;
        if(field==='sku')equal=a===b;
        else{
          const re=field==='reviewCount'?/^\d+$/:/^\d+(?:[.,]\d+)?$/;
          if(!re.test(a)||!re.test(b))continue;
          const x=Number(a.replace(',','.')),y=Number(b.replace(',','.'));
          if(!Number.isFinite(x)||!Number.isFinite(y)||(field==='reviewCount'&&(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))))continue;
          equal=x===y;
        }
        push(productEvidence.rows,{id,field,declared:a,visible:b,kind:equal?'match':'value-difference'});
      }
    }
    // A group reference with an explicitly different reverse reference is review evidence.
    if(record.types.includes('ProductGroup')&&record.variantIds){
      for(const variant of record.variantIds){
        const matches=final.map.get(variant);
        if(matches?.length!==1||!matches[0].types.includes('Product')||!matches[0].isVariantOf?.length)continue;
        if(!matches[0].isVariantOf.includes(id))push(productEvidence.variantRelations,{groupId:id,variantId:variant,reverseGroupIds:matches[0].isVariantOf,kind:'variant-group-reference-difference'});
      }
    }
  }
  if(productEvidence.rows.length===MAX||productEvidence.variantRelations.length===MAX)productEvidence.status='partial';
  report.productEvidence=productEvidence;
  const answers=report.answers;
  if(Array.isArray(ev.questions)){
    answers.status=ev.questionLimited?'partial':'compared';
    const sections=questionSections(m);
    for(const type of ['FAQPage','QAPage']){
      const evidence=questionMarkup(m,type,sections);
      if(evidence.truncated||evidence.unverified)answers.status='partial';
      for(const q of evidence.items){
        const matches=ev.questions.filter(r=>norm(r.question)===norm(q.question));
        const matched=matches.length===1&&passage(matches[0].answer,q.answer);
        push(answers.rows,{type,question:q.question.slice(0,1000),answerKind:q.kind,initialMatch:q.matched,renderedMatch:matches.length===1?matched:null,
          kind:matched?(q.matched?'observed-both':'rendered-match-only'):matches.length>1?'ambiguous-question':'rendered-match-unverified'});
      }
    }
    if(answers.rows.length===MAX)answers.status='partial';
  }
  const dates=report.dates;
  if(Array.isArray(ev.dates)){
    dates.status=ev.datesLimited?'partial':'compared';
    for(const d of ev.dates){
      const id=url(d.itemId,ev.baseUrl),records=final.map.get(id);if(records?.length!==1)continue;
      for(const field of d.properties||[]){
        const a=exactDate(records[0][field]),b=exactDate(d.value);
        if(a===null||b===null)continue;
        push(dates.rows,{id,field,declared:records[0][field],visible:d.value,kind:a===b?'match':'value-difference'});
      }
    }
  }
  const forms=report.formContext;
  if(Array.isArray(ev.formEvidence)){
    forms.status=ev.formsLimited?'partial':'observed';
    const counts=new Map();
    for(const f of ev.formEvidence)counts.set(f.name,(counts.get(f.name)||0)+1);
    for(const f of ev.formEvidence){
      if(!f.name||counts.get(f.name)!==1)continue;
      const id=url(f.itemId,ev.baseUrl),action=safeDestination(f.action,ev.baseUrl);
      if(!action)continue;
      push(forms.rows,{name:f.name,action,method:f.method,explicitItemId:id,linkedEntityTypes:final.map.get(id)?.length===1?final.map.get(id)[0].types:null});
    }
  }
  report.status=[report.structured,commercial,answers,dates,forms,contentFields,productEvidence].every(x=>x.status!=='partial'&&x.status!=='unverified')?'compared':'partial';
  return report;
}
