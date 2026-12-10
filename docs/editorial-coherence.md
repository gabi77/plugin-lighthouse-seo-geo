# GEO — Cohérence éditoriale inter-pages (v0.13.0)

[English](editorial-coherence.en.md)

Le crawl existant conserve ses contrôles de liens internes, canonical, hreflang, métadonnées et similarité. La comparaison d’identités est renforcée sans requête supplémentaire. Seules les déclarations JSON-LD avec un contexte Schema.org reconnu et un identifiant HTTP(S) explicite résolu sont comparées entre URL finales distinctes. Les objets sans identifiant exploitable ou avec un contexte non interprété ne constituent pas une preuve d’incohérence.

Pour un même @id, le rapport signale les différences de noms, types disjoints (hors simple couple Organization/LocalBusiness), références Person/Organization, profils sameAs disjoints et références auteur/éditeur disjointes d'un Article, NewsArticle ou BlogPosting. Les ensembles de références éditoriales doivent être complets et explicites pour être comparés. L’absence de champ, les profils qui se recouvrent et les types complémentaires ne suffisent pas à établir un écart.

Ces écarts sont des indices à examiner, non des erreurs confirmées. Les traductions, co-auteurs, types complémentaires et profils différents peuvent être légitimes. Le rapport conserve les preuves par page dans entityConflicts et indique la couverture dans editorialEntityCoverage. L’inventaire entities se limite désormais aux entités effectivement comparables. Maximum : 200 déclarations par page, 50 références par propriété, 2 048 caractères par valeur et 20 000 paires examinées par crawl. Les limites de collecte et de comparaison sont explicites ; aucun résultat négatif ne prouve une cohérence globale.

Les rapports audit.site.json et audit.site.html sont enrichis, y compris la restitution HTML de la similarité déjà calculée. Aucun score supplémentaire ni modification des audits Lighthouse. Le crawl reste facultatif et borné par les paramètres existants.

## Relations techniques et historique

Le champ `siteRelations` complète les diagnostics existants : les chaînes d’au moins deux liens canonical sont suivies uniquement dans le graphe des URL finales réellement observées. Les cycles, terminaisons autoréférentes, destinations externes, déclarations ambiguës ou suites non vérifiées sont distingués. Les redirections HTTP ne sont pas assimilées à des arêtes canonical. Le contrôle direct des cibles reste dans `canonicalChecks`.

Les affectations hreflang sont comparées pour les pages observées qui se référencent réciproquement : un même code associé à plusieurs cibles ou à deux cibles différentes dans le groupe mérite examen. Les retours manquants restent traités par le diagnostic existant. Les codes sont comparés sans distinction de casse ; aucune nouvelle validation syntaxique de langue. Au plus 100 déclarations hreflang par page et 200 constats par famille ; les limites et observations contradictoires sont explicites.

Le comparatif historique `--baseline` inclut désormais title, description et hreflang pour les observations HTML réussies de la même URL finale. L’ordre des ensembles canonical/hreflang n’est pas considéré comme une évolution. Les rapports historiques sans données de page restent compatibles, mais la comparaison des métadonnées est alors indisponible.

## Concordance RSS/Atom, sitemap et crawl

L’inspection des flux conserve au plus 100 URL absolues HTTP(S) de contenu par flux (link RSS ou alternate Atom HTML). Les URL relatives, les liens d’enclosure et les identifiants non URL ne sont pas interprétés comme des URL de page. Les fragments sont ignorés et les identifiants d’accès exclus. La comparaison `feedCoverage` réutilise uniquement les flux déjà inspectés, les URL échantillonnées des sitemaps et les pages déjà explorées. Une correspondance positive constitue une preuve locale ; une absence dans un échantillon reste non vérifiée. Aucune nouvelle requête ni extension du budget de crawl.
