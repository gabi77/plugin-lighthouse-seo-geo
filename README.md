# Lighthouse SEO & GEO

**Français** · [English](README.en.md)

[![Version](https://img.shields.io/badge/version-2.2.0-0969da)](CHANGELOG.md)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.8.0-F44B21?logo=lighthouse&logoColor=white)](#installer-et-lancer-le-premier-audit)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.19-339933?logo=node.js&logoColor=white)](#installer-et-lancer-le-premier-audit)
[![Audits](https://img.shields.io/badge/audits-40%20Advanced%20%7C%2035%20Basic-7b61ff)](#choisir-le-mode)
[![Site crawl](https://img.shields.io/badge/site%20crawl-optionnel-2ea44f)](#explorer-plusieurs-pages-et-comparer-deux-passages)
[![Langues](https://img.shields.io/badge/langues-FR%20%7C%20EN-007acc)](README.en.md)
[![CLI](https://img.shields.io/badge/CLI-supported-2ea44f?logo=gnubash&logoColor=white)](#choisir-le-mode)
[![License](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-CI%20%2B%20Chrome-2ea44f?logo=githubactions&logoColor=white)](#développement-et-versions)

Le plugin complète Lighthouse par des diagnostics de référencement technique, d’accès des moteurs et assistants IA (GEO), et de mesure du Largest Contentful Paint (LCP). Il permet par exemple de suivre une URL déclarée dans un sitemap jusqu’à sa destination finale et de retrouver l’en-tête HTTP qui y impose un `noindex`.

**Migration 2.0.0** : [guide pour les intégrateurs](docs/migration-2.0.md).

## Installer et lancer le premier audit

Prérequis : **Node.js 22.19 ou supérieur**, npm et Chrome ou Chromium. Le dépôt fixe Lighthouse à **13.8.0**. Si la CLI ne trouve pas le navigateur, renseigner le chemin de son exécutable dans `CHROME_PATH`.

```bash
git clone https://github.com/gabi77/plugin-lighthouse-seo-geo.git
cd plugin-lighthouse-seo-geo
npm ci
npm run audit -- https://www.lemonde.fr/ --lang fr --output reports/premier
```

Ouvrir **`reports/premier/audit.report.html`**. Ce premier audit porte sur une page, utilise le mode Advanced et fonctionne sans historique. Pour installer une version publiée précise, ajouter `--branch v2.2.0` à la commande de clonage lorsque le tag figure dans la [liste des tags](https://github.com/gabi77/plugin-lighthouse-seo-geo/tags). Le paquet s’installe depuis le dépôt Git.

## Choisir le mode

Le projet fournit **35 contrôles en mode Basic** et **40 contrôles en mode Advanced**. Ces nombres comptent les contrôles du projet, en complément des catégories natives SEO, Accessibility et Agentic Browsing.

| Fonction | Basic | Advanced (par défaut) |
|---|---|---|
| SEO avancé et GEO sur le HTML initial et la réponse HTTP | Oui | Oui |
| AEO : sections de questions, correspondances FAQPage et QAPage (hors score) | Oui | Oui |
| Agentic Browsing natif (WebMCP, llms.txt, ARD) et Accessibility | Oui | Oui |
| Comparaison HTML initial / DOM rendu | — | Oui |
| Diagnostics robots.txt et llms.txt | Artefacts natifs | Collecte robots publique et artefact llms.txt natif |
| Sitemaps XML et inspection RSS/Atom | — | Oui |
| Preuves sémantiques, commerciales, AEO et dates | — | Oui (CLI) |
| Profils HTTP de test identifiés | — | Option `--agent-probes` (CLI) |
| Disponibilité des champs et chronologie GEO | — | Oui |
| Performance native de Lighthouse et diagnostic des défilements | — | Oui |
| Crawl optionnel via la CLI | Oui | Oui, avec croisement des sitemaps et de la politique robots |
| Nombre d'audits | **35** | **40** |

**CLI dédiée.** Pour disposer de la commande depuis un autre dossier, exécuter `npm link` dans le dépôt après `npm ci`. Sans installation globale, utiliser `npm run audit --` depuis le dépôt.

```bash
lighthouse-seo-geo https://www.lemonde.fr/ --mode basic --lang en
lighthouse-seo-geo --help --lang fr
lighthouse-seo-geo --version
```

**Lighthouse direct.** Les deux configurations se lancent depuis la racine du dépôt. La configuration Basic compose les trois plugins locaux et quatre diagnostics fondés sur les artefacts natifs. Advanced ajoute les collecteurs nécessaires au rendu, aux fichiers du site et au LCP. Les exports inter-pages et la comparaison de rapports sont fournis par la CLI dédiée.

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --locale=fr
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --locale=en-US
```

[Preuves Advanced : périmètre, limites et profils HTTP facultatifs](docs/advanced-evidence.md).

## Lire les diagnostics

La [politique de couverture](docs/audit-coverage.md) documente les audits retirés et la priorité de la notation native. Les anciens identifiants ne sont pas réutilisés pour des contrôles différents.

| Volet | Que vérifier dans le rapport ? |
|---|---|
| **SEO avancé** | Déclarations multiples de titre ou de description, canonical HTML et HTTP, directives Googlebot, hreflang et données structurées. Pour un produit, le chemin JSON-LD indique la propriété concernée. La comparaison avec le prix visible exige une offre identifiable et des valeurs comparables. |
| **GEO** | Règle robots applicable à l’URL pour chaque agent, usage de recherche ou d’entraînement, restrictions d’extraits et signaux éditoriaux. Le SEO natif porte le verdict d’indexabilité ; le GEO croise uniquement blocage d’exploration et noindex ; seule l’autorisation des extraits Google contribue à la note GEO. Un 100 peut donc coexister avec un noindex. |
| **AEO** | Passages associés aux questions du HTML initial et correspondance locale des réponses FAQPage ou QAPage déclarées. Sans score, obligation de FAQ ni prédiction. Visibilité CSS/JS et sens à vérifier manuellement. |
| **Performance · LCP** | Lire le LCP du premier chargement dans la catégorie Performance. La frise des candidats LCP, des entrées utilisateur et des défilements provient du second chargement. Si un carrousel hors écran défile en mode CSS `mandatory` avant le premier candidat, refaire plusieurs mesures dans les mêmes conditions avec activation différée du snap. Une chronologie isolée ne suffit pas pour attribuer un `NO_LCP` au CSS. |

Le rapport distingue les anomalies notées, les recommandations, les vérifications partielles et les observations manuelles. Les scores portent sur la navigation observée. L’indexation effective et les citations dans les réponses des IA nécessitent d’autres observations. Chaque règle et sa référence sont détaillées dans le [catalogue des contrôles](docs/rules.md). Le diagnostic de performance est illustré dans [l’étude de cas sur le LCP et le scroll-snap](https://www.gabi77.com/no-lcp-scroll-snap-mandatory).

![Priorités du rapport](docs/status-fr.svg)

**Fichiers du site.** Depuis la version 0.4.1, le plugin reconnaît `License:` dans robots.txt comme une métadonnée indépendante des autorisations d’exploration. Un HTTP 429 sur robots.txt ou llms.txt est affiché comme une collecte limitée, avec contenu non vérifié. Si Lighthouse reçoit déjà un 429 sur robots.txt, le plugin évite une seconde requête. Le diagnostic complémentaire llms.txt réutilise la collecte native et cible les destinations résolues, les répétitions et le placement du titre au-delà des contrôles natifs. Les liens ne sont pas visités ; l’absence ne modifie pas le score personnalisé.

### Chronologie GEO en SVG

![Frise GEO d’une fiche produit de test avec apparition différée du prix](docs/screenshots/geo-timeline-fr.svg)

En mode Advanced, ouvrir **« Quand les informations de la page deviennent-elles disponibles ? »** dans la catégorie GEO dans `audit.report.html`. L’en-tête donne le nombre de champs visibles et nomme ceux qui manquent à la fin de la collecte. Pour le prix ou le début de l’article, il indique aussi le délai entre la réception du HTML et la première observation du texte lorsque les deux repères existent. Sélectionner une étape de la frise pour afficher sa preuve. Le tableau « Comparer les champs par source » rapproche le HTML, le JSON-LD et le texte visible. La CLI écrit aussi **`audit.geo-timeline.svg`**, autonome et consultable hors ligne. Lighthouse lancé directement affiche le tableau chronologique.

La frise suit le titre, le prix, la devise et la disponibilité sur une fiche produit ; le titre, l’auteur, la date et le premier paragraphe sur un article. Les champs facultatifs SKU, note agrégée, nombre d’avis et date de modification apparaissent lorsque déclarés ou observés. Un profil générique suit le titre et le premier paragraphe. Les extraits initiaux sont datés à la fin de la réponse HTML, même si le navigateur en a déjà rendu une partie. Le texte visible est relevé par sondage (200 ms), avec un dernier relevé à la fin de la collecte. Les sélecteurs s’appuient sur le balisage explicite, notamment `itemprop` et le prix final Magento. Une entrée « non observé » indique la limite de cette collecte. En v0.6.0, Lighthouse mesure d’abord la performance avec ses pondérations habituelles. Après la fin de la trace, Advanced recharge la page dans un contexte Chrome neuf et y observe les champs et les défilements pendant huit secondes au maximum à partir du début de la navigation. Tous les événements de la frise, y compris le dernier candidat LCP, proviennent de ce second chargement. Son en-tête rappelle le LCP natif du premier. Si le second chargement échoue, la mesure native reste disponible. La chronologie fonctionne dès le premier passage, même sans candidat LCP.

## Explorer plusieurs pages et comparer deux passages

La CLI reçoit **une URL de départ**. Avec `--crawl`, elle explore par défaut jusqu’à **20 pages de même origine**, à une profondeur de **1**. Le rapport relie les destinations en erreur à leurs pages sources et ancres. Il montre aussi les redirections des canonical, les retours hreflang, les métadonnées répétées et les liens HTML de pagination. Une URL non visitée reste identifiée comme telle.

```bash
npm run audit -- https://www.lemonde.fr/ --crawl --output reports/avant
npm run audit -- https://www.lemonde.fr/ --crawl \
  --baseline reports/avant/audit.site.json --output reports/apres
```

Ouvrir **`reports/apres/audit.site.html`** pour lire les changements. La comparaison attend un rapport inter-pages de version 0.4 ou supérieure et la même URL de départ. Deux dossiers distincts conservent les preuves avant et après.

| Option CLI | Usage |
|---|---|
| `--lang fr\|en` | Langue des diagnostics ; français par défaut. Les extraits de page gardent leur langue. |
| `--mode advanced\|basic` | Choix de collecte. `--basic` est un raccourci. |
| `--crawl-pages 10 --crawl-depth 2` | Exemple de budget personnalisé. Limites : 1 à 20 pages et 0 à 3 niveaux. |
| `--profile profil.json` | Applique la première règle dont le préfixe correspond au chemin de l’URL. |
| `--baseline chemin/audit.site.json` | Compare le crawl courant au passage enregistré. |
| `--output dossier` | Dossier des rapports ; `reports/` par défaut. |
| `--no-sandbox` | Option explicite de lancement de Chrome pour les conteneurs qui en ont besoin. |

Exemple de `profil.json` pour une boutique :

```json
[
  {"pathPrefix": "/catalogue/", "indexable": true},
  {"pathPrefix": "/checkout/", "indexable": false}
]
```

Le profil indique l’intention pour le diagnostic inter-pages. Pour l’appliquer à plusieurs pages, associer `--profile` à `--crawl`. Avec un profil ou une baseline seuls, la CLI examine uniquement l’URL de départ.

## Fichiers produits

| Fichier | Contenu |
|---|---|
| `audit.report.html` | Rapport Lighthouse à ouvrir pour examiner la page et, en Advanced, la chronologie LCP. |
| `audit.report.json` | Résultats Lighthouse complets. |
| `audit.findings.json` | Constats du plugin, preuves, priorités et couverture pour la CI. Les identifiants et les codes restent stables en FR/EN. |
| `audit.site.html`, `audit.site.json` | Synthèse inter-pages et preuves détaillées. Créés avec un crawl, un profil ou une baseline. |

La CLI retourne **0** pour un audit terminé, **1** pour une erreur d’arguments ou de lancement ou une exécution interrompue, **2** pour un rapport comportant une erreur d’exécution. Une anomalie SEO ordinaire peut donc apparaître dans un rapport avec un code de sortie 0.

<details>
<summary>Voir les captures du rapport et de la CLI</summary>

![Diagnostic GEO](docs/screenshots/geo-category-fr.png)

[Aperçu des scores](docs/screenshots/report-overview-fr.svg) · [SEO avancé](docs/screenshots/seo-advanced-fr.png) · [Matrice robots](docs/screenshots/robots-fr.png) · [Sitemaps](docs/screenshots/sitemaps-fr.png) · [llms.txt](docs/screenshots/llms-fr.png) · [Aide CLI](docs/screenshots/cli-fr.svg)

</details>

## Développement et versions

Modifier les règles dans `packages/core/` et les traductions dans `packages/core/i18n/en.json`, puis régénérer les modules anglais et les catalogues avant les tests :

```bash
npm run build
npm test
npm run test:integration
npm run test:cli
```

Les tests d’intégration utilisent Chrome sur des pages locales, dont un carrousel hors écran et des réponses HTTP 429. `CHROME_PATH` désigne l’exécutable de Chrome ou de Chromium. Dans un conteneur exécuté en root, Chrome refuse de démarrer avec son sandbox : lancer alors `CHROME_NO_SANDBOX=1 npm run test:integration` et `CHROME_NO_SANDBOX=1 npm run test:cli`.

Le script `npm test` passe le motif entre guillemets, `node --test "test/*.test.js"` : Node l’étend lui-même, sans dépendre du shell. Lancer les tests sans npm, sous Node 22 ou sur un autre dépôt qui embarque ce plugin, demande la même forme, par exemple `node --test "tests/*.test.mjs"`. Sans les guillemets, un shell qui n’étend pas le motif transmet le texte tel quel et Node ne trouve aucun fichier.

`npm run measure:sitemaps` mesure la mémoire et le temps CPU de la lecture des sitemaps sur des fichiers synthétiques de 50 Mo, cas adverses compris.

Après validation des tests sur `main`, GitHub Actions crée le tag annoté `vX.Y.Z` correspondant à la version de `package.json`. Le workflow publie ensuite la version dans **Releases** avec les notes générées par GitHub. Une relance conserve le tag et la release déjà publiés.

[Historique des versions](CHANGELOG.md) · [Licence MIT](LICENSE)

[Matrice complète des audits personnalisés](docs/coverage-matrix.md) — références natives, périmètres, propriétaires et poids revus.

[Méthodologie AEO et limites](docs/aeo.md).

Les diagnostics GEO de provenance (JSON-LD et HTML), d’identité et de dates restent informatifs : ils ne vérifient ni les sources distantes, ni la fiabilité des identités, ni les citations par les moteurs IA.

[WebMCP : observations complémentaires et limites](docs/webmcp.md).

[RSS et Atom : découverte, inspection et fraîcheur déclarée](docs/feeds.md).

[Cohérence éditoriale et technique inter-pages](docs/editorial-coherence.md).

[Protocole de stabilisation, mesure de mémoire et temps d’audit](docs/stability.md).

### Qualification des ressources

Les comparatifs 2.2.0 utilisent la 2.1.0 comme référence. Le protocole couvre le CPU Node.js, les mesures échantillonnées de l’arbre de processus Linux et les audits locaux successifs ou simultanés. La concurrence en production reste inchangée. Aucun gain chiffré n’est annoncé sans mesures. [Protocole de qualification (EN)](docs/resource-qualification-2.2.md).
