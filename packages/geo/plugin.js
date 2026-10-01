export default {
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
      "path": "lighthouse-plugin-geo-audit/audits/geo-date-signals.js"
    },
    {
      "path": "lighthouse-plugin-geo-audit/audits/geo-content-review.js"
    }
  ],
  "category": {
    "title": "GEO",
    "description": "Score limité à HTTP/directives Google et extraits. Lire les diagnostics de couverture : aucun score prédictif de classement ou de citation IA.",
    "supportedModes": [
      "navigation"
    ],
    "auditRefs": [
      {
        "id": "geo-indexability",
        "weight": 3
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
        "id": "geo-date-signals",
        "weight": 0
      },
      {
        "id": "geo-content-review",
        "weight": 0
      }
    ]
  }
};
