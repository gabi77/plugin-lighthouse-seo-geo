import {message} from 'lighthouse-seo-geo-core/i18n.js';
import {aeoDefinitions} from 'lighthouse-seo-geo-core/aeo-audits.js';
import {coverageRegistry} from 'lighthouse-seo-geo-core/coverage-registry.js';
export default {
  audits: aeoDefinitions.map(({id})=>({path:'lighthouse-plugin-aeo-audit/audits/'+id+'.js'})),
  category: {
    title:message('aeo.category','AEO — Questions et réponses','AEO — Questions and answers'),
    description:message('aeo.description','Diagnostics textuels complémentaires, sans score prédictif ni obligation de FAQ.','Complementary textual diagnostics, with no predictive score or mandatory FAQ.'),
    supportedModes:['navigation'],
    auditRefs:aeoDefinitions.map(({id})=>({id,weight:coverageRegistry[id].weight})),
  },
};
