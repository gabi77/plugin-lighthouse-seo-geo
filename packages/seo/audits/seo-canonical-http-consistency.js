import {makeAudit, seoRules} from 'lighthouse-seo-geo-core';
export default makeAudit(seoRules.find(rule => rule.id === 'seo-canonical-http-consistency'));
