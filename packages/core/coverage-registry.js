// Explicit, manually reviewed scope. A unique concept key is a maintenance guard,
// not a proof of semantic equivalence. Changes require review and matching tests.
export const reviewedLighthouseVersion = '13.6.0';
export const coverageRegistry = Object.freeze({
  "seo-title-details": {
    "owner": "seo",
    "mode": "basic",
    "weight": 2,
    "concept": "title-multiplicity",
    "native": [
      "document-title"
    ],
    "scope": {
      "fr": "Multiplicité des titres initiaux, pas leur absence.",
      "en": "Initial title multiplicity, not absence."
    }
  },
  "seo-description-details": {
    "owner": "seo",
    "mode": "basic",
    "weight": 1,
    "concept": "description-multiplicity",
    "native": [
      "meta-description"
    ],
    "scope": {
      "fr": "Multiplicité des descriptions initiales, pas leur absence.",
      "en": "Initial description multiplicity, not absence."
    }
  },
  "seo-canonical-details": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "canonical-initial-evidence",
    "native": [
      "canonical"
    ],
    "scope": {
      "fr": "Preuves des déclarations HTML initiales, hors score.",
      "en": "Initial HTML declaration evidence, unscored."
    }
  },
  "seo-indexability-details": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "googlebot-directives",
    "native": [
      "is-crawlable",
      "http-status-code"
    ],
    "scope": {
      "fr": "Déclarations Googlebot explicites.",
      "en": "Explicit Googlebot declarations."
    }
  },
  "seo-heading-structure": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "heading-initial-structure",
    "native": [
      "heading-order"
    ],
    "scope": {
      "fr": "Inventaire des titres initiaux et hiérarchie, sans pénalité.",
      "en": "Initial heading inventory and hierarchy, unscored."
    }
  },
  "seo-hreflang-details": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "hreflang-local-evidence",
    "native": [
      "hreflang"
    ],
    "scope": {
      "fr": "Détails des déclarations locales, hors score.",
      "en": "Local declaration details, unscored."
    }
  },
  "seo-jsonld-syntax": {
    "owner": "seo",
    "mode": "basic",
    "weight": 2,
    "concept": "jsonld-json-syntax",
    "native": [],
    "scope": {
      "fr": "Syntaxe JSON des blocs JSON-LD.",
      "en": "JSON syntax of JSON-LD blocks."
    }
  },
  "seo-structured-data-profile": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "schema-type-profile",
    "native": [],
    "scope": {
      "fr": "Types et pistes de vérification des données structurées.",
      "en": "Structured-data types and verification guidance."
    }
  },
  "seo-robots-conflicts": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "robots-contradictions",
    "native": [
      "is-crawlable"
    ],
    "scope": {
      "fr": "Contradictions entre directives et effet restrictif.",
      "en": "Directive contradictions and restrictive precedence."
    }
  },
  "seo-robots-parameters": {
    "owner": "seo",
    "mode": "basic",
    "weight": 1,
    "concept": "preview-parameter-syntax",
    "native": [],
    "scope": {
      "fr": "Validité des valeurs de prévisualisation Google.",
      "en": "Google preview parameter value validity."
    }
  },
  "seo-canonical-http-consistency": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "canonical-http-evidence",
    "native": [
      "canonical"
    ],
    "scope": {
      "fr": "Preuves HTML initial et HTTP, sans seconde note native.",
      "en": "Initial HTML and HTTP evidence without duplicate native scoring."
    }
  },
  "seo-canonical-placement": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "canonical-placement-evidence",
    "native": [
      "canonical"
    ],
    "scope": {
      "fr": "Emplacement head/body et forme des déclarations.",
      "en": "Head/body placement and declaration form."
    }
  },
  "seo-hreflang-self-reference": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "hreflang-self-reference",
    "native": [
      "hreflang"
    ],
    "scope": {
      "fr": "Autodéclaration dans les liens locaux.",
      "en": "Self-reference among local links."
    }
  },
  "seo-jsonld-context": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "jsonld-context-limits",
    "native": [],
    "scope": {
      "fr": "Portée de l'interprétation des contextes JSON-LD.",
      "en": "JSON-LD context interpretation limits."
    }
  },
  "seo-product-required-fields": {
    "owner": "seo",
    "mode": "basic",
    "weight": 2,
    "concept": "product-rich-result-fields",
    "native": [],
    "scope": {
      "fr": "Propriétés de base des extraits produit.",
      "en": "Product rich-result base properties."
    }
  },
  "seo-product-offer-prices": {
    "owner": "seo",
    "mode": "basic",
    "weight": 2,
    "concept": "product-offer-price-values",
    "native": [],
    "scope": {
      "fr": "Valeurs et cohérence des prix des offres.",
      "en": "Offer price values and consistency."
    }
  },
  "seo-breadcrumb-required-fields": {
    "owner": "seo",
    "mode": "basic",
    "weight": 2,
    "concept": "breadcrumb-item-fields",
    "native": [],
    "scope": {
      "fr": "Propriétés des éléments BreadcrumbList.",
      "en": "BreadcrumbList item properties."
    }
  },
  "seo-article-recommendations": {
    "owner": "seo",
    "mode": "basic",
    "weight": 0,
    "concept": "article-recommended-fields",
    "native": [],
    "scope": {
      "fr": "Propriétés éditoriales recommandées pour Article.",
      "en": "Recommended Article properties."
    }
  },
  "geo-snippet-eligibility": {
    "owner": "geo",
    "mode": "basic",
    "weight": 1,
    "concept": "google-snippet-block",
    "native": [],
    "scope": {
      "fr": "Interdiction totale des extraits Google, non prédictive.",
      "en": "Complete Google snippet blocking, not predictive."
    }
  },
  "geo-snippet-controls": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "snippet-policy-inventory",
    "native": [],
    "scope": {
      "fr": "Inventaire par agent et data-nosnippet, sans seconde note.",
      "en": "Per-agent policy inventory and data-nosnippet, unscored."
    }
  },
  "geo-identity-signals": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "identity-entities",
    "native": [],
    "scope": {
      "fr": "Identités, sameAs et références communes personne/organisation.",
      "en": "Identities, sameAs and shared person/organization references."
    }
  },
  "geo-entity-linking": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "entity-local-relations",
    "native": [],
    "scope": {
      "fr": "Relations locales et provenance déclarée en JSON-LD et HTML.",
      "en": "Local relationships and declared JSON-LD and HTML provenance."
    }
  },
  "geo-author-publisher-consistency": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "editorial-authorship",
    "native": [],
    "scope": {
      "fr": "Auteurs et éditeurs des contenus éditoriaux.",
      "en": "Editorial authors and publishers."
    }
  },
  "geo-date-signals": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "editorial-date-consistency",
    "native": [],
    "scope": {
      "fr": "Syntaxe et ordre des dates éditoriales déclarées.",
      "en": "Syntax and order of declared editorial dates."
    }
  },
  "geo-multimodal-readiness": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "media-source-entities",
    "native": [
      "image-alt"
    ],
    "scope": {
      "fr": "Sources initiales et entités multimédias, sans alt.",
      "en": "Initial media sources and entities, not alt text."
    }
  },
  "geo-main-content-readiness": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "main-content-structure",
    "native": [
      "landmark-one-main"
    ],
    "scope": {
      "fr": "Structure initiale du contenu principal, sans verdict d'accessibilité.",
      "en": "Initial main content structure, not an accessibility verdict."
    }
  },
  "geo-bing-grounding-controls": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "bing-grounding-policy",
    "native": [
      "is-crawlable"
    ],
    "scope": {
      "fr": "Directives spécifiques au grounding Bing, sans note.",
      "en": "Bing grounding-specific directives, unscored."
    }
  },
  "geo-content-review": {
    "owner": "geo",
    "mode": "basic",
    "weight": 0,
    "concept": "manual-content-value",
    "native": [],
    "scope": {
      "fr": "Revue humaine de la valeur du contenu.",
      "en": "Human content-value review."
    }
  },
  "seo-rendered-metadata-drift": {
    "owner": "seo",
    "mode": "advanced",
    "weight": 0,
    "concept": "metadata-render-drift",
    "native": [
      "document-title",
      "meta-description",
      "canonical",
      "is-crawlable"
    ],
    "scope": {
      "fr": "Différence entre métadonnées initiales et rendues.",
      "en": "Initial versus rendered metadata differences."
    }
  },
  "seo-robots-file": {
    "owner": "seo",
    "mode": "advanced",
    "weight": 0,
    "concept": "robots-file-detailed-evidence",
    "native": [
      "robots-txt"
    ],
    "scope": {
      "fr": "Syntaxe détaillée, limites de collecte et déclarations Sitemap.",
      "en": "Detailed syntax, collection limits and Sitemap declarations."
    }
  },
  "seo-sitemap-files": {
    "owner": "seo",
    "mode": "advanced",
    "weight": 0,
    "concept": "sitemap-google-limits",
    "native": [],
    "scope": {
      "fr": "Limites Google, découverte et lecture bornée des sitemaps.",
      "en": "Google limits, discovery and bounded sitemap reading."
    }
  },
  "geo-field-timeline": {
    "owner": "geo",
    "mode": "advanced",
    "weight": 0,
    "concept": "field-visibility-timeline",
    "native": [],
    "scope": {
      "fr": "Chronologie des champs sur second chargement isolé.",
      "en": "Field timeline on isolated second navigation."
    }
  },
  "geo-robots-access": {
    "owner": "geo",
    "mode": "advanced",
    "weight": 0,
    "concept": "agent-specific-robots-policy",
    "native": [
      "is-crawlable"
    ],
    "scope": {
      "fr": "Décisions robots.txt par agent, notamment IA.",
      "en": "robots.txt decisions per agent, including AI."
    }
  },
  "geo-rendered-content": {
    "owner": "geo",
    "mode": "advanced",
    "weight": 0,
    "concept": "content-render-drift",
    "native": [],
    "scope": {
      "fr": "Différence entre texte initial et rendu.",
      "en": "Initial versus rendered text differences."
    }
  },
  "geo-google-access-summary": {
    "owner": "geo",
    "mode": "advanced",
    "weight": 0,
    "concept": "robots-noindex-interaction",
    "native": [
      "is-crawlable",
      "http-status-code",
      "robots-txt"
    ],
    "scope": {
      "fr": "Interaction entre blocage d'exploration et noindex.",
      "en": "Interaction between crawl blocking and noindex."
    }
  },
  "geo-llms-file": {
    "owner": "geo",
    "mode": "advanced",
    "weight": 0,
    "concept": "llms-destination-structure",
    "native": [
      "llms-txt"
    ],
    "scope": {
      "fr": "Destinations, répétitions et placement du H1.",
      "en": "Destinations, repetitions and H1 placement."
    }
  },
  "perf-lcp-scroll-snap": {
    "owner": "performance",
    "mode": "advanced",
    "weight": 0,
    "concept": "scroll-snap-lcp-diagnostic",
    "native": [
      "largest-contentful-paint"
    ],
    "scope": {
      "fr": "Chronologie du défilement sur second chargement, pas une mesure LCP de remplacement.",
      "en": "Second-navigation scroll timeline, not a replacement LCP measurement."
    }
  },
  "aeo-question-sections": {
    "owner": "aeo",
    "mode": "basic",
    "weight": 0,
    "concept": "question-section-passages",
    "native": [],
    "scope": {
      "fr": "Questions explicites et passages associés dans le HTML initial.",
      "en": "Explicit questions and associated passages in initial HTML."
    }
  },
  "aeo-faq-consistency": {
    "owner": "aeo",
    "mode": "basic",
    "weight": 0,
    "concept": "faq-pair-correspondence",
    "native": [],
    "scope": {
      "fr": "Correspondance textuelle locale des paires FAQPage déclarées.",
      "en": "Local textual correspondence of declared FAQPage pairs."
    }
  },
  "aeo-qa-consistency": {
    "owner": "aeo",
    "mode": "basic",
    "weight": 0,
    "concept": "qa-answer-correspondence",
    "native": [],
    "scope": {
      "fr": "Correspondance locale des réponses acceptées ou suggérées QAPage.",
      "en": "Local correspondence of QAPage accepted or suggested answers."
    }
  }
});
export const categoryOwners = Object.freeze({seo:'lighthouse-plugin-seo-advanced',geo:'lighthouse-plugin-geo-audit',performance:'performance',aeo:'lighthouse-plugin-aeo-audit'});
