import {Audit} from 'lighthouse';
import {modelForAudit} from './document.js';
import {table as frTable} from './audit-engine.js';
import {table as enTable} from './en/audit-engine.js';
import {bilingualAudit} from './i18n.js';
import {sharedQuestionSections, questionMarkup} from './aeo.js';

export const aeoDefinitions = [
  {id:'aeo-question-sections',type:null,fr:['Questions et passages de réponse dans le HTML initial','Repère les questions explicites et le texte de la section suivante. Heuristique limitée au HTML initial, sans exigence de FAQ, de longueur ou de visibilité réelle.'],en:['Questions and answer passages in initial HTML','Detects explicit questions and following section text. Initial HTML heuristic only, with no FAQ, length or actual visibility requirement.'],source:'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide'},
  {id:'aeo-faq-consistency',type:'FAQPage',fr:['FAQPage : correspondance des questions et réponses','Compare les paires déclarées aux sections du HTML initial. Une absence de correspondance exacte ne prouve pas une incohérence. FAQPage est facultatif.'],en:['FAQPage: question and answer correspondence','Compares declared pairs with initial HTML sections. Lack of an exact match does not prove inconsistency. FAQPage is optional.'],source:'https://schema.org/FAQPage'},
  {id:'aeo-qa-consistency',type:'QAPage',fr:['QAPage : correspondance des réponses acceptées et suggérées','Compare les réponses acceptées ou suggérées avec la section de leur question. Ne valide ni éligibilité aux résultats enrichis ni visibilité réelle.'],en:['QAPage: accepted and suggested answer correspondence','Compares accepted or suggested answers with their question section. Does not validate rich-result eligibility or actual visibility.'],source:'https://developers.google.com/search/docs/appearance/structured-data/qapage'},
];
const strings={
 fr:{info:'Information',review:'À vérifier',unknown:'Non vérifié',scope:'Diagnostic heuristique du HTML initial ; pas de rendu CSS/JS ni de validation sémantique.',basis:'Correspondance textuelle locale',check:'Vérifier manuellement le passage dans le contenu rendu.',found:'Passage candidat',empty:'Aucun passage candidat identifié',match:'Correspondance textuelle locale',missing:'Correspondance non établie dans le périmètre',ambiguous:'Plusieurs sections candidates',none:'Aucune question explicite dans le périmètre ; aucune obligation.',absent:'Type non déclaré ; aucune obligation.',partial:'Analyse partielle : limite de collecte ou références non interprétées.',matchedSummary:'Correspondances textuelles établies ; seules les différences sont détaillées.',line:'ligne',reference:'Documentation'},
 en:{info:'Information',review:'Review',unknown:'Unverified',scope:'Initial HTML heuristic; no CSS/JS rendering or semantic validation.',basis:'Local textual correspondence',check:'Manually verify the passage in rendered content.',found:'Candidate passage',empty:'No candidate passage identified',match:'Local textual correspondence',missing:'Correspondence not established within scope',ambiguous:'Multiple candidate sections',none:'No explicit questions within scope; not required.',absent:'Type not declared; not required.',partial:'Partial analysis: collection limit or unresolved references.',matchedSummary:'Textual matches established; only differences are detailed.',line:'line',reference:'Documentation'}
};
const excerpt = answer => {
  const chars=Array.from(answer);
  return chars.length>240?chars.slice(0,240).join('')+'…':answer;
};
const structured = (q, sourceType, matchType) => ({
  question:q.question, answer:q.answer, answerExcerpt:excerpt(q.answer),
  sourceType, matchType, property:q.kind??null, selector:q.selector??null, line:q.line??null,
});
function localized(def,lang){
 const s=strings[lang], makeTable=lang==='fr'?frTable:enTable;
 return class extends Audit {
   static get meta(){return {id:def.id,title:def[lang][0],description:def[lang][1]+' ['+s.reference+']('+def.source+').',scoreDisplayMode:'informative',requiredArtifacts:['MainDocumentContent','URL']};}
   static audit(artifacts){
     const m=modelForAudit(artifacts);
     const sections=sharedQuestionSections(m);
     const row=(element,observation,priority=s.info)=>({element:element.slice(0,1200),observation:observation.slice(0,1200),priority,basis:s.basis,expected:s.scope,correction:s.check,reference:{type:'link',url:def.source,text:s.reference}});
     let items=[],partial=sections.truncated;
     if(!def.type){
       items=sections.sections.map(q=>({...row(q.question,q.answer?s.found+': '+excerpt(q.answer):s.empty,q.answer?s.info:s.review),...structured(q,'HTML',q.answer?'candidate':'missing')}));
       if(!items.length&&!partial)return {score:null,notApplicable:true,details:makeTable([row(def.id,s.none)])};
     }else{
       const evidence=questionMarkup(m,def.type,sections);
       if(!evidence.declared)return {score:null,notApplicable:true,details:makeTable([row(def.type,s.absent)])};
       partial=evidence.truncated||evidence.unverified>0;
       items=evidence.items.filter(q=>def.type!=='FAQPage'||!q.matched).map(q=>({...row(q.question+' · '+q.kind,(q.matched?s.match:q.ambiguous?s.ambiguous:s.missing)+': '+excerpt(q.answer),q.matched?s.info:s.unknown),...structured(q,def.type,q.matched?'matched':q.ambiguous?'ambiguous':'unmatched')}));
       if(def.type==='FAQPage') {
         const matchedCount=evidence.items.filter(q=>q.matched).length;
         if(matchedCount)items.unshift({...row(def.type,s.matchedSummary),matchedCount,matchType:'summary'});
       }
     }
     if(partial)items.unshift(row(def.id,s.partial,s.unknown));
     return {score:null,details:makeTable(items)};
   }
 };
}
export function makeAeoAudit(id){
 const def=aeoDefinitions.find(d=>d.id===id);
 if(!def)throw new Error('Unknown AEO audit '+id);
 return bilingualAudit(localized(def,'fr'),localized(def,'en'));
}
