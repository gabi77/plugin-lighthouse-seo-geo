import {message} from 'lighthouse-seo-geo-core/i18n.js';
const title = message('seo.category', "SEO avancé", "Advanced SEO");
const description = message('seo.description', "Contrôles techniques et diagnostics détaillés. Le score ne couvre que les règles applicables et vérifiables, pas tout le référencement.", "Detailed technical checks and diagnostics. The score covers only applicable and verifiable rules, not all SEO.");
const plugin = {
  "audits": [
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-title-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-description-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-canonical-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-indexability-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-heading-structure.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-link-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-language-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-hreflang-details.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-jsonld-syntax.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-structured-data-profile.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-robots-conflicts.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-robots-parameters.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-canonical-http-consistency.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-canonical-placement.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-hreflang-self-reference.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-image-alternatives.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-anchor-specificity.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-jsonld-context.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-product-required-fields.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-product-offer-prices.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-breadcrumb-required-fields.js"
    },
    {
      "path": "lighthouse-plugin-seo-advanced/audits/seo-article-recommendations.js"
    }
  ],
  "category": {
    "title": {
      "i18nId": "lighthouse-seo-geo | seo.category",
      "formattedDefault": "Advanced SEO"
    },
    "description": {
      "i18nId": "lighthouse-seo-geo | seo.description",
      "formattedDefault": "Detailed technical checks and diagnostics. The score covers only applicable and verifiable rules, not all SEO."
    },
    "supportedModes": [
      "navigation"
    ],
    "auditRefs": [
      {
        "id": "seo-title-details",
        "weight": 2
      },
      {
        "id": "seo-description-details",
        "weight": 1
      },
      {
        "id": "seo-canonical-details",
        "weight": 2
      },
      {
        "id": "seo-indexability-details",
        "weight": 3
      },
      {
        "id": "seo-heading-structure",
        "weight": 0
      },
      {
        "id": "seo-link-details",
        "weight": 0
      },
      {
        "id": "seo-language-details",
        "weight": 1
      },
      {
        "id": "seo-hreflang-details",
        "weight": 1
      },
      {
        "id": "seo-jsonld-syntax",
        "weight": 2
      },
      {
        "id": "seo-structured-data-profile",
        "weight": 0
      },
      {
        "id": "seo-robots-conflicts",
        "weight": 0
      },
      {
        "id": "seo-robots-parameters",
        "weight": 1
      },
      {
        "id": "seo-canonical-http-consistency",
        "weight": 2
      },
      {
        "id": "seo-canonical-placement",
        "weight": 1
      },
      {
        "id": "seo-hreflang-self-reference",
        "weight": 0
      },
      {
        "id": "seo-image-alternatives",
        "weight": 0
      },
      {
        "id": "seo-anchor-specificity",
        "weight": 0
      },
      {
        "id": "seo-jsonld-context",
        "weight": 0
      },
      {
        "id": "seo-product-required-fields",
        "weight": 2
      },
      {
        "id": "seo-product-offer-prices",
        "weight": 2
      },
      {
        "id": "seo-breadcrumb-required-fields",
        "weight": 2
      },
      {
        "id": "seo-article-recommendations",
        "weight": 0
      }
    ]
  }
};
plugin.category.title = title;
plugin.category.description = description;
export default plugin;
