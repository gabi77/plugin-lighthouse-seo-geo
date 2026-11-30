# Référentiel des contrôles

Chaque règle expose une preuve, un critère, une action et une référence officielle. Les exigences pour un résultat enrichi ne sont pas des obligations universelles de référencement. Les pondérations constituent un choix du plugin, pas une notation Google.

Les contextes JSON-LD externes, alias et vocabulaires personnalisés ne sont pas développés. Une vérification partielle reste explicitement signalée.

## seo-title-details

**Une seule déclaration du titre HTML dans le head**

Contrôle du HTML initial. La longueur est informative : aucune limite arbitraire de caractères.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/title-link).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-description-details

**Une seule déclaration de description dans le HTML initial**

La description peut servir à produire un extrait ; elle ne garantit pas celui affiché par le moteur.

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/snippet).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-canonical-details

**La canonical HTML déclarée est exploitable**

Vérifie la déclaration HTML locale. La cible et les canonical HTTP ne sont pas vérifiées ; une canonical externe peut être légitime.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-indexability-details

**Aucun blocage local Googlebot détecté**

Profil : page publique destinée à Google. Examine statut HTTP et directives génériques/Googlebot. Ne prouve ni exploration ni indexation.

- Traitement : noté, poids 3 ; erreurs certaines uniquement.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-heading-structure

**Structure des titres du HTML initial**

Diagnostic éditorial : plusieurs H1 ou un saut de niveau ne constituent pas automatiquement une erreur SEO.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/title-link).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-link-details

**Diagnostic des liens HTML**

Inspecte les ancres du HTML initial. Ne visite pas les cibles et ne prétend pas détecter tous les liens cassés.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-language-details

**Le document déclare une langue valide**

Bonne pratique HTML/accessibilité. Google ne détermine pas la langue du contenu uniquement à partir de cet attribut.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://www.w3.org/International/questions/qa-html-language-declarations).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-hreflang-details

**Les déclarations hreflang locales sont exploitables**

Vérifie langues et URL absolues HTTP(S). La réciprocité et le statut des cibles nécessitent un crawl séparé.

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-jsonld-syntax

**Les blocs JSON-LD ont une syntaxe JSON valide**

Validation syntaxique uniquement : ne certifie ni Schema.org ni l’éligibilité aux résultats enrichis. Microdata et RDFa non analysés.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-structured-data-profile

**Données structurées : types et pistes de vérification**

Inventaire JSON-LD et conseils par type détecté, sans validation exhaustive des propriétés ni de leur véracité.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-robots-conflicts

**Directives robots : contradictions et effet restrictif**

Analyse des combinaisons génériques et Googlebot. Les règles d’autres robots restent indépendantes.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-robots-parameters

**Valeurs des paramètres de prévisualisation Google**

Vérifie max-snippet, max-image-preview et max-video-preview ; pas toutes les directives possibles.

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-canonical-http-consistency

**Cohérence canonical entre HTML et en-têtes HTTP**

Compare les déclarations locales ; ne visite pas la cible et ne détermine pas la canonical choisie par Google.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-canonical-placement

**Emplacement et forme des canonical HTML**

Une canonical relative est prise en charge par Google mais déconseillée. Elle ne fait pas échouer ce contrôle.

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-hreflang-self-reference

**Hreflang : référence à la page elle-même**

Compare à l’URL finale observée. Les canonical alternatives et les liens de retour doivent être examinés séparément.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/specialty/international/localized-versions).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-image-alternatives

**Images : alternatives textuelles et contexte**

Contrôle local uniquement.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/google-images).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-anchor-specificity

**Ancres : libellés génériques à contextualiser**

Contrôle local uniquement.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-jsonld-context

**JSON-LD : portée de la validation Schema.org**

Contrôle local uniquement.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-product-required-fields

**Product : propriétés de base des extraits produit**

Contrôle name et présence d’une branche offers/review/aggregateRating. Pas de certification complète Product ni merchant listings.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-product-offer-prices

**Product : prix des Offer et AggregateOffer**

Profil Product snippets. Offer : devise recommandée ; AggregateOffer : devise exigée. Références @id locales simples. Pas de vérification du prix visible ni des stocks.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-breadcrumb-required-fields

**BreadcrumbList : propriétés des éléments du fil d’Ariane**

Validation locale des champs essentiels ; ne vérifie pas la pertinence du parcours ni l’accessibilité des cibles.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-article-recommendations

**Article : recommandations de balisage Google**

Google ne définit pas de propriété obligatoire pour Article dans cette documentation. Conseils uniquement, sans pénalité ni promesse de résultat enrichi.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/article).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-indexability

**Indexabilité Google : diagnostic SEO associé**

Consulter seo-indexability-details pour le statut HTTP et les directives applicables à Googlebot.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/ai-features).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-snippet-eligibility

**Les extraits Google ne sont pas entièrement désactivés**

Profil : page publique destinée aux fonctionnalités IA de Google. Une restriction volontaire reste légitime ; le score mesure uniquement ce prérequis technique.

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/ai-features).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-snippet-controls

**Restrictions d’extraits pour les moteurs**

Les directives sont présentées par agent. Une restriction peut être volontaire ; aucune pénalité automatique.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/ai-features).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-identity-signals

**Entités d’identité déclarées**

Inventorie les entités Person, Organization, LocalBusiness, WebSite et ProfilePage et leurs identifiants. L’absence d’un champ facultatif n’est pas une pénalité.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/organization).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-entity-linking

**Relations entre les entités JSON-LD**

Vérifie localement les relations author, publisher, isPartOf, brand, mainEntity et about, ainsi que les références @id résolubles dans le document.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-author-publisher-consistency

**Auteurs et éditeurs des contenus éditoriaux**

Pour Article, NewsArticle et BlogPosting, inventorie les auteurs et l’éditeur sans imposer un auteur individuel aux autres types de page.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/article).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-date-signals

**Dates éditoriales déclarées et cohérentes**

Contrôle la syntaxe et l’ordre datePublished/dateModified lorsque ces propriétés existent. Aucune date n’est imposée aux pages intemporelles.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/structured-data/article).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-multimodal-readiness

**Contenu image et vidéo techniquement exploitable**

Diagnostic des médias visibles et des entités ImageObject/VideoObject. Google recommande des images et vidéos pertinentes pour les expériences de recherche, sans exiger un quota.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-main-content-readiness

**Le contenu principal est identifiable**

Diagnostic de structure : privilégie un contenu principal identifiable et un HTML lisible, sans exiger un balisage sémantique parfait ni un nombre minimal de mots.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-agentic-readiness

**Contrôles interactifs compréhensibles par les agents et technologies d’assistance**

Diagnostic des noms accessibles et des contrôles HTML. Les agents de navigateur peuvent exploiter le DOM, le rendu visuel et l’arbre d’accessibilité ; ce contrôle ne garantit pas leur réussite.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-bing-grounding-controls

**Directives pouvant limiter Bing/Copilot et le grounding**

Diagnostic spécifique à Bing : noindex, nosnippet, noarchive et nocache peuvent limiter l’indexation, les citations ou la profondeur de grounding selon la documentation Bing.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial et réponse HTTP observée.
- [Documentation officielle](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-content-review

**Qualité et valeur propre du contenu**

Revue manuelle : contenu non générique, expérience ou expertise utile, faits vérifiables, sources lorsque pertinentes et réponse claire au besoin. Aucun quota de mots, FAQ ou llms.txt n’est imposé.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## Collecte avancée

### seo-robots-file

Récupération, syntaxe des directives, groupes et déclarations Sitemap. Diagnostic hors score. [Référence](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).

### seo-sitemap-files

Sitemaps déclarés et chemins usuels, index et gzip ; limites Google de 50 000 entrées et 50 Mo non compressés par sitemap ; 6 fichiers lus (2 en parallèle), 12 requêtes et 50 déclarations robots.txt au plus, profondeur 1, même origine, 60 s au total. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

### geo-llms-file

Diagnostic facultatif du Markdown à /llms.txt. Aucune exigence Google ni garantie de citation. Diagnostic hors score. [Référence](https://llmstxt.org/).

### geo-robots-access

Décisions robots.txt par agent, indépendamment du WAF et des droits d’entraînement. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

### geo-field-timeline

Disponibilité des champs produit ou article dans le HTML, le JSON-LD et le DOM, avec repère LCP observé sur un second chargement après la mesure Lighthouse. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### geo-rendered-content

Texte initial/rendu ; la différence ne prouve pas une perte d’indexation. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### seo-rendered-metadata-drift

Title, description, directives robots/Googlebot, canonical et nombre de blocs JSON-LD avant/après JavaScript. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### geo-google-access-summary

Synthèse HTTP/robots/noindex et limites de couverture. Indexation réelle non vérifiée. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/appearance/ai-features).

### perf-lcp-scroll-snap

Défilements et candidats LCP du second chargement, hors score. [Étude de cas](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).
