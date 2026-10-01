# Référentiel des contrôles

Chaque règle expose une preuve, un critère, une action et une référence officielle. Les exigences pour un résultat enrichi ne sont pas des obligations universelles de référencement. Les pondérations constituent un choix du plugin, pas une notation Google.

Les contextes JSON-LD externes, alias et vocabulaires personnalisés ne sont pas développés. Une vérification partielle reste explicitement signalée.

## seo-title-details

**Le titre HTML est unique et renseigné**

Contrôle du HTML initial. La longueur est informative : aucune limite arbitraire de caractères.

- Traitement : noté, poids 2 ; erreurs certaines uniquement.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/title-link).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## seo-description-details

**La description est unique et renseignée**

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

- Traitement : noté, poids 1 ; erreurs certaines uniquement.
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

**Aucun obstacle local à l’indexation Google détecté**

Prérequis technique pour une page publique : HTTP 200 et absence de noindex applicable à Googlebot. Ne garantit aucune citation par une IA.

- Traitement : noté, poids 3 ; erreurs certaines uniquement.
- Périmètre : HTML initial et réponse HTTP observée.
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

**Identification de l’éditeur et des auteurs**

Présence de déclarations, sans vérification de l’identité ni mesure d’autorité. Un auteur individuel n’est pas requis sur toutes les pages.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-date-signals

**Dates éditoriales déclarées**

Inventaire des dates déclarées. Une date récente n’est pas en soi une preuve de qualité et aucune date n’est imposée aux pages intemporelles.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## geo-content-review

**Le contenu répond clairement au besoin du lecteur**

Vérification manuelle : réponses précises, faits vérifiables, sources utiles et informations propres au sujet. Ni FAQ, ni longueur minimale, ni llms.txt imposés.

- Traitement : informatif ou manuel, hors score.
- Périmètre : HTML initial.
- [Documentation officielle](https://developers.google.com/search/docs/appearance/ai-features).
- Référentiel revu le 30 septembre 2026 ; à réexaminer lors des évolutions Google.

## Collecte avancée

### seo-robots-file

Récupération, syntaxe des directives, groupes et déclarations Sitemap. Diagnostic hors score. [Référence](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).

### seo-sitemap-files

Sitemaps déclarés et chemins usuels, index et gzip ; 6 fichiers, profondeur 1, 2 Mio par fichier. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

### geo-llms-file

Diagnostic facultatif du Markdown à /llms.txt. Aucune exigence Google ni garantie de citation. Diagnostic hors score. [Référence](https://llmstxt.org/).

### geo-robots-access

Décisions robots.txt par agent, indépendamment du WAF et des droits d’entraînement. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/robots/intro).

### geo-rendered-content

Texte initial/rendu ; la différence ne prouve pas une perte d’indexation. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### seo-rendered-metadata-drift

Title, description, directives robots/Googlebot, canonical et nombre de blocs JSON-LD avant/après JavaScript. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

### geo-google-access-summary

Synthèse HTTP/robots/noindex et limites de couverture. Indexation réelle non vérifiée. Diagnostic hors score. [Référence](https://developers.google.com/search/docs/appearance/ai-features).

