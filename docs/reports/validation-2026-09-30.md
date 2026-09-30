# Validation sur sites réels — 30 septembre 2026

Lighthouse 13.5.0, Chromium 153, navigation mobile par défaut, pages d’accueil uniquement. Les deux exécutions ont produit leurs rapports HTML/JSON et aucun audit en erreur.

L’environnement utilise un proxy de sortie. La vérification du certificat a été désactivée **uniquement pour ces deux essais** afin de franchir le certificat du proxy ; cette option ne fait pas partie du script livré. Ces essais ne valident donc ni TLS ni la performance réseau représentative des visiteurs.

| Site | SEO Lighthouse | SEO avancé | GEO : prérequis techniques Google |
|---|---:|---:|---:|
| https://www.cap-adrenaline.com/ | 100/100 | 100/100 | 100/100 |
| https://www.gabi77.com/ | 100/100 | 100/100 | 100/100 |

Le score GEO porte uniquement sur HTTP/directives d’indexation et autorisation des extraits Google. Les résultats robots et les conseils éditoriaux sont hors score. **Il ne mesure pas la visibilité effective dans les réponses IA.**

## Points relevés

- **Cap Adrénaline** : 8 ancres à vérifier manuellement (libellé non détecté par l’heuristique ou href absent), dont les icônes de réseaux sociaux. Une zone `data-nosnippet` est déclarée ; vérifier si cette exclusion est intentionnelle. Les types JSON-LD sont inventoriés, sans certification complète Schema.org.
- **Cap Adrénaline** : robots.txt autorise l’URL d’accueil pour Googlebot, bingbot, OAI-SearchBot et GPTBot dans la réponse observée. Cela ne prouve pas l’accès via le WAF depuis les IP réelles des robots.
- **gabi77.com** : 45 ancres, aucune anomalie simple détectée ; 3 blocs JSON-LD syntaxiquement valides. La collecte de robots.txt a dépassé 8 secondes : résultat **non vérifié**, et non « autorisé ».
- Les deux pages contiennent déjà du texte dans le HTML initial. Les différences de longueur avec le texte visible ne démontrent pas à elles seules une perte de contenu : éléments masqués et normalisation diffèrent.

## https://www.cap-adrenaline.com/

Collecte : 2026-09-30T20:17:33.301Z. [Résultats structurés des audits personnalisés](./cap-adrenaline-2026-09-30.json).

### Le titre HTML est unique et renseigné

Identifiant : `seo-title-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| title — ligne 15 du HTML initial | Cap Adrénaline – Réservez ou offrez des expériences partout en France (69 caractères) | Conserver un titre unique, descriptif et propre à la page. |

### La description est unique et renseignée

Identifiant : `seo-description-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| meta — ligne 2 du HTML initial | Cap Adrénaline vous permet de réserver ou d’offrir des activités et expériences partout en France : sensations fortes, loisirs, ateliers découvertes, bien-être et idées cadeaux, selon votre budget. (197 caractères) | Rédiger une description unique et fidèle au contenu. |

### La canonical HTML déclarée est exploitable

Identifiant : `seo-canonical-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| link — ligne 28 du HTML initial | https://www.cap-adrenaline.com/ → https://www.cap-adrenaline.com/ | Conserver une canonical HTTP(S) unique sans fragment ; vérifier sa cible. |

### Aucun blocage local Googlebot détecté

Identifiant : `seo-indexability-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Réponse principale | HTTP 200 | Pour une page indexable, servir son contenu avec un statut 200. |
| meta — ligne 3 du HTML initial [*] | INDEX,FOLLOW | Retirer noindex uniquement si cette page doit être indexée. Les directives restrictives priment. |

### Structure des titres du HTML initial

Identifiant : `seo-heading-structure`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| h1 — ligne 74 du HTML initial | Votre plateforme d’activités de loisirs à réserver ou à offrir | Vérifier que les titres décrivent et organisent le contenu. |
| h2 — ligne 122 du HTML initial | Nos activités les plus populaires ❤️ | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 131 du HTML initial | Saut en parachute | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 139 du HTML initial | Vol en montgolfière | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 147 du HTML initial | Pilotage de voiture | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 155 du HTML initial | Stage de survie | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 163 du HTML initial | Cours d'œnologie | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 171 du HTML initial | Massage bien-être | Vérifier que les titres décrivent et organisent le contenu. |
| h2 — ligne 183 du HTML initial | L'automne tout en douceur 🍂💆 | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 191 du HTML initial | Massage en duo | Vérifier que les titres décrivent et organisent le contenu. |

63 éléments au total ; seuls les 10 premiers sont repris ici.

### Diagnostic des liens HTML

Identifiant : `seo-link-details`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| a — ligne 37 du HTML initial | # | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 52 du HTML initial | # | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 74 du HTML initial | href : (absent) | Pour naviguer vers une page, utiliser <a href="/destination">Libellé</a>. |
| a — ligne 820 du HTML initial | https://www.facebook.com/capadrenaline | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 821 du HTML initial | https://www.instagram.com/capadrenaline | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 822 du HTML initial | https://www.tiktok.com/@capadrenaline | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 823 du HTML initial | https://www.youtube.com/channel/UC0WyUEGi4zwiUzeK2iH4jIw | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |
| a — ligne 824 du HTML initial | https://fr.linkedin.com/company/cap-adrenaline | Vérifier le nom accessible et ajouter un libellé descriptif si nécessaire. |

### Le document déclare une langue valide

Identifiant : `seo-language-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| html[lang] | fr | Déclarer la langue réelle, par exemple <html lang="fr">. |

### Les déclarations hreflang locales sont exploitables

Identifiant : `seo-hreflang-details`. Mode : notApplicable.


### Les blocs JSON-LD ont une syntaxe JSON valide

Identifiant : `seo-jsonld-syntax`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| script — ligne 1114 du HTML initial | JSON valide | Vérifier aussi la conformité au type et au contenu visible. |

### Données structurées : types et pistes de vérification

Identifiant : `seo-structured-data-profile`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| WebSite | CAP ADRENALINE | Comparer au contenu visible et aux exigences officielles du type. |
| Corporation | CAP ADRENALINE | Comparer au contenu visible et aux exigences officielles du type. |
| PostalAddress | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| ContactPoint | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| OnlineStore | CAP ADRENALINE | Comparer au contenu visible et aux exigences officielles du type. |
| ContactPoint | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| ContactPoint | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| PostalAddress | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| MerchantReturnPolicy | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| ShippingService | Frais de livraison | Comparer au contenu visible et aux exigences officielles du type. |

13 éléments au total ; seuls les 10 premiers sont repris ici.

### Aucun obstacle local à l’indexation Google détecté

Identifiant : `geo-indexability`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Réponse principale | HTTP 200 | Pour une page indexable, servir son contenu avec un statut 200. |
| meta — ligne 3 du HTML initial [*] | INDEX,FOLLOW | Retirer noindex uniquement si cette page doit être indexée. Les directives restrictives priment. |

### Les extraits Google ne sont pas entièrement désactivés

Identifiant : `geo-snippet-eligibility`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Directives Google | Aucun nosnippet ou max-snippet:0 applicable détecté. | Aucune correction automatique proposée. |

### Restrictions d’extraits pour les moteurs

Identifiant : `geo-snippet-controls`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| div — ligne 74 du HTML initial | data-nosnippet | Cette portion de contenu est exclue des extraits pour les moteurs qui prennent en charge cette directive. |
| Périmètre | HTML initial et en-têtes observés ; les politiques varient selon le moteur. | Aucune correction automatique proposée. |

### Identification de l’éditeur et des auteurs

Identifiant : `geo-identity-signals`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| WebSite | CAP ADRENALINE | Vérifier que ces informations sont exactes et accessibles aux lecteurs. |

### Dates éditoriales déclarées

Identifiant : `geo-date-signals`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Dates | Aucune date éditoriale JSON-LD détectée | À vérifier uniquement si pertinent pour ce contenu. |

### Le contenu répond clairement au besoin du lecteur

Identifiant : `geo-content-review`. Mode : manual.


### Politique robots.txt par moteur

Identifiant : `geo-robots-access`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Googlebot | Autorisé par robots.txt — Recherche Google, y compris fonctionnalités IA | Comparer à votre politique. Vérifier séparément WAF/CDN, authentification et logs des vrais robots. |
| bingbot | Autorisé par robots.txt — Recherche Bing | Comparer à votre politique. Vérifier séparément WAF/CDN, authentification et logs des vrais robots. |
| OAI-SearchBot | Autorisé par robots.txt — Recherche OpenAI | Comparer à votre politique. Vérifier séparément WAF/CDN, authentification et logs des vrais robots. |
| GPTBot | Autorisé par robots.txt — Entraînement OpenAI — choix indépendant de la recherche | Comparer à votre politique. Vérifier séparément WAF/CDN, authentification et logs des vrais robots. |

### Contenu initial et contenu rendu par JavaScript

Identifiant : `geo-rendered-content`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Texte initial | 3064 caractères — Plus d'émotions, tout simplement Votre plateforme d’activités de loisirs à réserver ou à offrir Nos activités les plus populaires ❤️ Saut en parachute Vol en montgolfière Pilotage de voiture Stage de survie Cours d'œnologie Massage bien-être L'automne tout en douceur 🍂💆 Profitez d'une parenthèse de douceur avec des expériences pour déconnecter et prendre soin de vous. Massage en duo 129 activité | Vérifier que les informations essentielles sont accessibles aux moteurs ciblés. |
| Texte rendu | 2807 caractères (capture limitée à 200 000) — Plus d'émotions, tout simplement Votre plateforme d’activités de loisirs à réserver ou à offrir Nos activités les plus populaires ❤️ Saut en parachute Vol en montgolfière Pilotage de voiture Stage de survie Cours d'œnologie Massage bien-être L'automne tout en douceur 🍂💆 Profitez d'une parenthèse de douceur avec des expériences pour déconnecter et prendre soin de vous. Massage en duo 129 activité | Inspecter les différences, les contenus masqués et les délais de chargement ; pas de conclusion automatique sur l’indexation. |

## https://www.gabi77.com/

Collecte : 2026-09-30T20:17:59.039Z. [Résultats structurés des audits personnalisés](./gabi77-2026-09-30.json).

### Le titre HTML est unique et renseigné

Identifiant : `seo-title-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| title — ligne 1 du HTML initial | Gabriel Janez - Développeur Full-Stack PHP & Magento (52 caractères) | Conserver un titre unique, descriptif et propre à la page. |

### La description est unique et renseignée

Identifiant : `seo-description-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| meta — ligne 1 du HTML initial | Développeur Full-Stack freelance spécialisé PHP, Magento 2 et e-commerce. 10+ ans d experience. Création de sites web performants et sur-mesure. (144 caractères) | Rédiger une description unique et fidèle au contenu. |

### La canonical HTML déclarée est exploitable

Identifiant : `seo-canonical-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| link — ligne 1 du HTML initial | https://www.gabi77.com/ → https://www.gabi77.com/ | Conserver une canonical HTTP(S) unique sans fragment ; vérifier sa cible. |

### Aucun blocage local Googlebot détecté

Identifiant : `seo-indexability-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Réponse principale | HTTP 200 | Pour une page indexable, servir son contenu avec un statut 200. |
| meta — ligne 1 du HTML initial [*] | index, follow | Retirer noindex uniquement si cette page doit être indexée. Les directives restrictives priment. |

### Structure des titres du HTML initial

Identifiant : `seo-heading-structure`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| h1 — ligne 85 du HTML initial | Développeur Full-Stack & Consultant Web | Vérifier que les titres décrivent et organisent le contenu. |
| h2 — ligne 96 du HTML initial | Des solutions adaptées à vos besoins | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | Développement Web | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | E-commerce | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | Consulting | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | Maintenance | Vérifier que les titres décrivent et organisent le contenu. |
| h2 — ligne 96 du HTML initial | Stack technique maîtrisé | Vérifier que les titres décrivent et organisent le contenu. |
| h2 — ligne 96 du HTML initial | Dernières réalisations | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | Belair Paris | Vérifier que les titres décrivent et organisent le contenu. |
| h3 — ligne 96 du HTML initial | Cap Adrenaline | Vérifier que les titres décrivent et organisent le contenu. |

12 éléments au total ; seuls les 10 premiers sont repris ici.

### Diagnostic des liens HTML

Identifiant : `seo-link-details`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Liens | 45 ancres ; aucune anomalie simple détectée. | Aucune correction automatique proposée. |

### Le document déclare une langue valide

Identifiant : `seo-language-details`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| html[lang] | fr | Déclarer la langue réelle, par exemple <html lang="fr">. |

### Les déclarations hreflang locales sont exploitables

Identifiant : `seo-hreflang-details`. Mode : notApplicable.


### Les blocs JSON-LD ont une syntaxe JSON valide

Identifiant : `seo-jsonld-syntax`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| script — ligne 18 du HTML initial | JSON valide | Vérifier aussi la conformité au type et au contenu visible. |
| script — ligne 48 du HTML initial | JSON valide | Vérifier aussi la conformité au type et au contenu visible. |
| script — ligne 83 du HTML initial | JSON valide | Vérifier aussi la conformité au type et au contenu visible. |

### Données structurées : types et pistes de vérification

Identifiant : `seo-structured-data-profile`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Person | Gabriel Janez | Comparer au contenu visible et aux exigences officielles du type. |
| PostalAddress | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| ProfessionalService | Gabriel Janez - Développeur Web Freelance | Comparer au contenu visible et aux exigences officielles du type. |
| PostalAddress | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| GeoCoordinates | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| Country | France | Comparer au contenu visible et aux exigences officielles du type. |
| BreadcrumbList | (sans nom) | Comparer au contenu visible et aux exigences officielles du type. |
| ListItem | Accueil | Comparer au contenu visible et aux exigences officielles du type. |

### Aucun obstacle local à l’indexation Google détecté

Identifiant : `geo-indexability`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Réponse principale | HTTP 200 | Pour une page indexable, servir son contenu avec un statut 200. |
| meta — ligne 1 du HTML initial [*] | index, follow | Retirer noindex uniquement si cette page doit être indexée. Les directives restrictives priment. |

### Les extraits Google ne sont pas entièrement désactivés

Identifiant : `geo-snippet-eligibility`. Mode : binary.

| Élément | Observation | Action |
|---|---|---|
| Directives Google | Aucun nosnippet ou max-snippet:0 applicable détecté. | Aucune correction automatique proposée. |

### Restrictions d’extraits pour les moteurs

Identifiant : `geo-snippet-controls`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Périmètre | HTML initial et en-têtes observés ; les politiques varient selon le moteur. | Aucune correction automatique proposée. |

### Identification de l’éditeur et des auteurs

Identifiant : `geo-identity-signals`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Person | Gabriel Janez | Vérifier que ces informations sont exactes et accessibles aux lecteurs. |

### Dates éditoriales déclarées

Identifiant : `geo-date-signals`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Dates | Aucune date éditoriale JSON-LD détectée | À vérifier uniquement si pertinent pour ce contenu. |

### Le contenu répond clairement au besoin du lecteur

Identifiant : `geo-content-review`. Mode : manual.


### Politique robots.txt par moteur

Identifiant : `geo-robots-access`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Googlebot | Non vérifié — Recherche Google, y compris fonctionnalités IA | Délai de 8 secondes dépassé. Vérifier https://www.gabi77.com/robots.txt. |
| bingbot | Non vérifié — Recherche Bing | Délai de 8 secondes dépassé. Vérifier https://www.gabi77.com/robots.txt. |
| OAI-SearchBot | Non vérifié — Recherche OpenAI | Délai de 8 secondes dépassé. Vérifier https://www.gabi77.com/robots.txt. |
| GPTBot | Non vérifié — Entraînement OpenAI — choix indépendant de la recherche | Délai de 8 secondes dépassé. Vérifier https://www.gabi77.com/robots.txt. |

### Contenu initial et contenu rendu par JavaScript

Identifiant : `geo-rendered-content`. Mode : informative.

| Élément | Observation | Action |
|---|---|---|
| Texte initial | 1562 caractères — Disponible pour de nouveaux projets Développeur Full-Stack & Consultant Web Plus de 20 ans d'expérience dans la création de solutions web performantes. Spécialisé en PHP, Magento, Symfony et architectures e-commerce. Démarrer un projet Voir mes réalisations 52+ Projets réalisés 20+ Années d'expérience 20+ Années d'expérience Developer.php class Developer { public $name = "Gabriel" ; public $skills | Vérifier que les informations essentielles sont accessibles aux moteurs ciblés. |
| Texte rendu | 1359 caractères (capture limitée à 200 000) — Disponible pour de nouveaux projets Développeur Full-Stack & Consultant Web Plus de 20 ans d'expérience dans la création de solutions web performantes. Spécialisé en PHP, Magento, Symfony et architectures e-commerce. Démarrer un projet Voir mes réalisations 52+ Projets réalisés 20+ Années d'expérience 20+ Années d'expérience Mes services Des solutions adaptées à vos besoins Expertise technique au  | Inspecter les différences, les contenus masqués et les délais de chargement ; pas de conclusion automatique sur l’indexation. |

