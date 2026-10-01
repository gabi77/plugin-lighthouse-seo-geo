import {SitemapFiles as Fr} from './site-files-implementation.js';
import {SitemapFiles as En} from './en/site-files-implementation.js';
import {bilingualAudit} from 'lighthouse-seo-geo-core/i18n.js';
export default bilingualAudit(Fr, En);
