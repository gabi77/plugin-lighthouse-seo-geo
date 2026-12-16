import {Audit} from 'lighthouse';
import {registerLocaleData, escapeIcuMessage} from 'lighthouse/shared/localization/format.js';
import {locales} from 'lighthouse/shared/localization/locales.js';
import translations from './i18n/en.json' with {type: 'json'};

export const languageOf = (artifacts, context) =>
  (context?.settings?.locale || artifacts?.settings?.locale || 'en-US').startsWith('fr') ? 'fr' : 'en';
export function message(id, fr, en) {
  const i18nId = `lighthouse-seo-geo | ${id}`;
  registerLocaleData('fr', {...locales.fr, [i18nId]: {message: escapeIcuMessage(fr)}});
  // L'anglais doit être une langue ENREGISTRÉE : `formattedDefault` ne survit
  // pas à `swapLocale`, qui laisserait sinon les chaînes en français.
  registerLocaleData('en-US', {...locales['en-US'], [i18nId]: {message: escapeIcuMessage(en)}});
  return {i18nId, formattedDefault: en};
}
export function bilingualAudit(Fr, En) {
  return class extends Audit {
    static get meta() {
      const fr = Fr.meta, en = En.meta;
      return {...en, requiredArtifacts: [...new Set([...en.requiredArtifacts, 'settings'])],
        ...Object.fromEntries(['title','failureTitle','description'].filter(k => en[k]).map(k => [k, message(`${en.id}.${k}`, fr[k], en[k])]))};
    }
    static audit(artifacts, context) {
      if (languageOf(artifacts, context) === 'fr') return Fr.audit(artifacts, context);
      // Only translate a collector-owned reason, never arbitrary page evidence.
      const page = artifacts.SeoGeoPage;
      const localized = page ? {...artifacts, SeoGeoPage: {...page, robots: {...page.robots,
        reason: Object.hasOwn(translations,page.robots?.reason) ? translations[page.robots.reason] : page.robots?.reason}}} : artifacts;
      return En.audit(localized, context);
    }
  };
}
