import {fileURLToPath} from 'node:url';
import seo from 'lighthouse-plugin-seo-advanced';
import geo from 'lighthouse-plugin-geo-audit';
import aeo from 'lighthouse-plugin-aeo-audit';
const path=relative=>fileURLToPath(new URL(relative,import.meta.url));
export default {
  extends:'lighthouse:default',
  plugins:[],
  settings:{locale:'fr',onlyCategories:['seo','accessibility','agentic-browsing','lighthouse-plugin-seo-advanced','lighthouse-plugin-geo-audit','lighthouse-plugin-aeo-audit']},
  audits:[...seo.audits,...geo.audits,...aeo.audits,path('../gatherers/basic-robots-file-audit.js'),path('../gatherers/basic-robots-audit.js'),path('../gatherers/basic-google-access-audit.js'),path('../gatherers/llms-file-audit.js')],
  categories:{
    'lighthouse-plugin-seo-advanced':{...seo.category,auditRefs:[...seo.category.auditRefs,{id:'seo-robots-file',weight:0}]},
    'lighthouse-plugin-geo-audit':{...geo.category,auditRefs:[...geo.category.auditRefs,{id:'geo-robots-access',weight:0},{id:'geo-google-access-summary',weight:0},{id:'geo-llms-file',weight:0}]},
    'lighthouse-plugin-aeo-audit':aeo.category,
  },
};
