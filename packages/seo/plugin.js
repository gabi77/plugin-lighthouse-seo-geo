export default {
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
    }
  ],
  "category": {
    "title": "SEO avancé",
    "description": "Contrôles locaux complémentaires pour une page publique indexable. Un score technique ne prédit pas le classement.",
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
      }
    ]
  }
};
