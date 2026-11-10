import {message} from 'lighthouse-seo-geo-core/i18n.js';
const title = message('geo.category', "GEO", "GEO");
const description = message('geo.description', "Score limité aux directives d’extraits Google. Indexabilité documentée dans SEO avancé. Lire les diagnostics de couverture : aucun score prédictif de classement ou de citation IA.", "Score limited to Google snippet directives. Indexability is reported under Advanced SEO. Read coverage diagnostics: this is not a prediction of ranking or AI citation.");
const plugin = {
  "audits": [
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-indexability.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-snippet-eligibility.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-snippet-controls.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-identity-signals.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-entity-linking.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-author-publisher-consistency.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-date-signals.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-multimodal-readiness.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-main-content-readiness.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-agentic-readiness.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-bing-grounding-controls.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-content-review.js"
    }
  ],
  "category": {
    "title": {
      "i18nId": "lighthouse-seo-geo | geo.category",
      "formattedDefault": "GEO"
    },
    "description": {
      "i18nId": "lighthouse-seo-geo | geo.description",
      "formattedDefault": "Score limited to Google snippet directives. Indexability is reported under Advanced SEO. Read coverage diagnostics: this is not a prediction of ranking or AI citation."
    },
    "supportedModes": [
      "navigation"
    ],
    "auditRefs": [
      {
        "id": "geo-indexability",
        "weight": 0
      },
      {
        "id": "geo-snippet-eligibility",
        "weight": 1
      },
      {
        "id": "geo-snippet-controls",
        "weight": 0
      },
      {
        "id": "geo-identity-signals",
        "weight": 0
      },
      {
        "id": "geo-entity-linking",
        "weight": 0
      },
      {
        "id": "geo-author-publisher-consistency",
        "weight": 0
      },
      {
        "id": "geo-date-signals",
        "weight": 0
      },
      {
        "id": "geo-multimodal-readiness",
        "weight": 0
      },
      {
        "id": "geo-main-content-readiness",
        "weight": 0
      },
      {
        "id": "geo-agentic-readiness",
        "weight": 0
      },
      {
        "id": "geo-bing-grounding-controls",
        "weight": 0
      },
      {
        "id": "geo-content-review",
        "weight": 0
      }
    ]
  }
};
plugin.category.title = title;
plugin.category.description = description;
export default plugin;
