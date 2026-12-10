# GEO — Cohérence éditoriale inter-pages (v0.13.0)

[English](editorial-coherence.en.md)

Le crawl existant conserve ses contrôles de liens internes, canonical, hreflang, métadonnées et similarité. La comparaison d’identités est renforcée sans requête supplémentaire. Seules les déclarations JSON-LD avec un contexte Schema.org reconnu et un identifiant HTTP(S) explicite résolu sont comparées entre URL finales distinctes. Les objets sans identifiant exploitable ou avec un contexte non interprété ne constituent pas une preuve d’incohérence.

Pour un même @id, le rapport signale les différences de noms, types disjoints (hors simple couple Organization/LocalBusiness), références Person/Organization, profils sameAs disjoints et références auteur/éditeur disjointes d'un Article, NewsArticle ou BlogPosting. Les ensembles de références éditoriales doivent être complets et explicites pour être comparés. L’absence de champ, les profils qui se recouvrent et les types complémentaires ne suffisent pas à établir un écart.

Ces écarts sont des indices à examiner, non des erreurs confirmées. Les traductions, co-auteurs, types complémentaires et profils différents peuvent être légitimes. Le rapport conserve les preuves par page dans entityConflicts et indique la couverture dans editorialEntityCoverage. L’inventaire entities se limite désormais aux entités effectivement comparables. Maximum : 200 déclarations par page, 50 références par propriété, 2 048 caractères par valeur et 20 000 paires examinées par crawl. Les limites de collecte et de comparaison sont explicites ; aucun résultat négatif ne prouve une cohérence globale.

Les rapports audit.site.json et audit.site.html sont enrichis, y compris la restitution HTML de la similarité déjà calculée. Aucun score supplémentaire ni modification des audits Lighthouse. Le crawl reste facultatif et borné par les paramètres existants.
