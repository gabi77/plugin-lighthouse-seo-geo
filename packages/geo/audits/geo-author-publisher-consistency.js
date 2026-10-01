import {makeAudit, geoRules} from 'lighthouse-seo-geo-core';
export default makeAudit(geoRules.find(rule => rule.id === 'geo-author-publisher-consistency'));
