# Matrice de couverture des audits personnalisés

Revue pour Lighthouse 13.8.0. Les identifiants natifs sont des références associées, pas des équivalences intégrales. Les contrôles Basic sont aussi exécutés en Advanced ; aucun résultat natif n’est recopié comme audit personnalisé. La clé de concept sert de garde-fou, pas de détecteur sémantique.

| Audit | Catégorie | Mode | Poids | Concept | Références natives | Périmètre |
|---|---|---|---:|---|---|---|
| `seo-title-details` | seo | basic | 2 | `title-multiplicity` | `document-title` | Multiplicité des titres initiaux, pas leur absence. |
| `seo-description-details` | seo | basic | 1 | `description-multiplicity` | `meta-description` | Multiplicité des descriptions initiales, pas leur absence. |
| `seo-canonical-details` | seo | basic | 0 | `canonical-initial-evidence` | `canonical` | Preuves des déclarations HTML initiales, hors score. |
| `seo-indexability-details` | seo | basic | 0 | `googlebot-directives` | `is-crawlable`, `http-status-code` | Déclarations Googlebot explicites. |
| `seo-heading-structure` | seo | basic | 0 | `heading-initial-structure` | `heading-order` | Inventaire des titres initiaux et hiérarchie, sans pénalité. |
| `seo-hreflang-details` | seo | basic | 0 | `hreflang-local-evidence` | `hreflang` | Détails des déclarations locales, hors score. |
| `seo-jsonld-syntax` | seo | basic | 2 | `jsonld-json-syntax` | — | Syntaxe JSON des blocs JSON-LD. |
| `seo-structured-data-profile` | seo | basic | 0 | `schema-type-profile` | — | Types et pistes de vérification des données structurées. |
| `seo-robots-conflicts` | seo | basic | 0 | `robots-contradictions` | `is-crawlable` | Contradictions entre directives et effet restrictif. |
| `seo-robots-parameters` | seo | basic | 1 | `preview-parameter-syntax` | — | Validité des valeurs de prévisualisation Google. |
| `seo-canonical-http-consistency` | seo | basic | 0 | `canonical-http-evidence` | `canonical` | Preuves HTML initial et HTTP, sans seconde note native. |
| `seo-canonical-placement` | seo | basic | 0 | `canonical-placement-evidence` | `canonical` | Emplacement head/body et forme des déclarations. |
| `seo-hreflang-self-reference` | seo | basic | 0 | `hreflang-self-reference` | `hreflang` | Autodéclaration dans les liens locaux. |
| `seo-jsonld-context` | seo | basic | 0 | `jsonld-context-limits` | — | Portée de l'interprétation des contextes JSON-LD. |
| `seo-product-required-fields` | seo | basic | 2 | `product-rich-result-fields` | — | Propriétés de base des extraits produit. |
| `seo-product-offer-prices` | seo | basic | 2 | `product-offer-price-values` | — | Valeurs et cohérence des prix des offres. |
| `seo-breadcrumb-required-fields` | seo | basic | 2 | `breadcrumb-item-fields` | — | Propriétés des éléments BreadcrumbList. |
| `seo-article-recommendations` | seo | basic | 0 | `article-recommended-fields` | — | Propriétés éditoriales recommandées pour Article. |
| `geo-snippet-eligibility` | geo | basic | 1 | `google-snippet-block` | — | Interdiction totale des extraits Google, non prédictive. |
| `geo-snippet-controls` | geo | basic | 0 | `snippet-policy-inventory` | — | Inventaire par agent et data-nosnippet, sans seconde note. |
| `geo-identity-signals` | geo | basic | 0 | `identity-entities` | — | Identités, sameAs et références communes personne/organisation. |
| `geo-entity-linking` | geo | basic | 0 | `entity-local-relations` | — | Relations locales et provenance déclarée en JSON-LD et HTML. |
| `geo-author-publisher-consistency` | geo | basic | 0 | `editorial-authorship` | — | Auteurs et éditeurs des contenus éditoriaux. |
| `geo-date-signals` | geo | basic | 0 | `editorial-date-consistency` | — | Syntaxe et ordre des dates éditoriales déclarées. |
| `geo-multimodal-readiness` | geo | basic | 0 | `media-source-entities` | `image-alt` | Sources initiales et entités multimédias, sans alt. |
| `geo-main-content-readiness` | geo | basic | 0 | `main-content-structure` | `landmark-one-main` | Structure initiale du contenu principal, sans verdict d'accessibilité. |
| `geo-bing-grounding-controls` | geo | basic | 0 | `bing-grounding-policy` | `is-crawlable` | Directives spécifiques au grounding Bing, sans note. |
| `geo-content-review` | geo | basic | 0 | `manual-content-value` | — | Revue humaine de la valeur du contenu. |
| `seo-rendered-metadata-drift` | seo | advanced | 0 | `metadata-render-drift` | `document-title`, `meta-description`, `canonical`, `is-crawlable` | Différence entre métadonnées initiales et rendues. |
| `seo-robots-file` | seo | advanced | 0 | `robots-file-detailed-evidence` | `robots-txt` | Syntaxe détaillée, limites de collecte et déclarations Sitemap. |
| `seo-sitemap-files` | seo | advanced | 0 | `sitemap-google-limits` | — | Limites Google, découverte et lecture bornée des sitemaps. |
| `geo-field-timeline` | geo | advanced | 0 | `field-visibility-timeline` | — | Chronologie des champs sur second chargement isolé. |
| `geo-robots-access` | geo | advanced | 0 | `agent-specific-robots-policy` | `is-crawlable` | Décisions robots.txt par agent, notamment IA. |
| `geo-rendered-content` | geo | advanced | 0 | `content-render-drift` | — | Différence entre texte initial et rendu. |
| `geo-google-access-summary` | geo | advanced | 0 | `robots-noindex-interaction` | `is-crawlable`, `http-status-code`, `robots-txt` | Interaction entre blocage d'exploration et noindex. |
| `geo-llms-file` | geo | advanced | 0 | `llms-destination-structure` | `llms-txt` | Destinations, répétitions et placement du H1. |
| `perf-lcp-scroll-snap` | performance | advanced | 0 | `scroll-snap-lcp-diagnostic` | `largest-contentful-paint` | Chronologie du défilement sur second chargement, pas une mesure LCP de remplacement. |
| `aeo-question-sections` | aeo | basic | 0 | `question-section-passages` | — | Questions explicites et passages associés dans le HTML initial. |
| `aeo-faq-consistency` | aeo | basic | 0 | `faq-pair-correspondence` | — | Correspondance textuelle locale des paires FAQPage déclarées. |
| `aeo-qa-consistency` | aeo | basic | 0 | `qa-answer-correspondence` | — | Correspondance locale des réponses acceptées ou suggérées QAPage. |
