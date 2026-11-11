# Lighthouse SEO & GEO

[![Version](https://img.shields.io/badge/version-0.4.1-0969da)](#version-et-compatibilité)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-13.6.0-F44B21?logo=lighthouse&logoColor=white)](#version-et-compatibilité)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.19-339933?logo=node.js&logoColor=white)](#version-et-compatibilité)
[![Audits](https://img.shields.io/badge/audits-42%20Advanced%20%7C%2034%20Basic-7b61ff)](#basic-ou-advanced-)
[![Site crawl](https://img.shields.io/badge/site%20crawl-optionnel-2ea44f)](#crawl-inter-pages-optionnel)
[![Langues](https://img.shields.io/badge/langues-FR%20%7C%20EN-007acc)](#langue-du-rapport)
[![CLI](https://img.shields.io/badge/CLI-supported-2ea44f?logo=gnubash&logoColor=white)](#deux-usages--cli-dédiée-et-plugin-lighthouse)
[![License](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-CI%20%2B%20Chrome-2ea44f?logo=githubactions&logoColor=white)](#développement-et-tests)

**Français** · [English](README.en.md)

Version approfondie : **42 audits complémentaires**, rapports en français et en anglais, deux catégories de plugins (SEO avancé et GEO) et une section **Performance · LCP** en mode Advanced. Compatible avec Node.js **22.19+** et testé avec Lighthouse **13.6.0**.

## Pourquoi utiliser Lighthouse SEO & GEO ?

Lighthouse natif couvre déjà de nombreux fondamentaux techniques. Ce projet ajoute une couche spécialisée destinée aux audits **SEO technique**, **données structurées**, **indexabilité**, **GEO / visibilité dans les moteurs et fonctions IA**, ainsi qu'aux fichiers qui influencent l'exploration d'un site.

Principaux avantages :

- **Un seul audit pour SEO + GEO** : deux catégories dédiées dans le rapport Lighthouse.
- **42 contrôles en mode Advanced** : métadonnées, canonical, hreflang, robots, directives d'indexation, données structurées, rendu JavaScript, robots.txt, sitemaps XML et llms.txt.
- **34 contrôles en mode Basic** : utilisables comme plugins Lighthouse sans collecte réseau complémentaire.
- **Rapports bilingues** : français ou anglais, sans modifier les identifiants techniques utilisés par les intégrations.
- **GEO / AI readiness détaillé** : matrice des crawlers IA, entités JSON-LD, auteur/éditeur, dates, multimédia, contenu principal, agent-readiness et contrôles Bing/Copilot.
- **Diagnostic explicable** : chaque règle expose le constat, les éléments observés, la correction proposée et une référence documentaire.
- **Références officielles** : Google Search Central, documentation Lighthouse, RFC 9309, W3C, OpenAI et autres sources pertinentes selon le contrôle.
- **Pas de fausses règles SEO** : aucune pénalité arbitraire sur un nombre de mots, une longueur de titre, un nombre de H1 ou la présence d'un llms.txt.
- **CLI autonome + plugin Lighthouse** : le même moteur peut être lancé directement ou intégré à Lighthouse.
- **Sortie exploitable en CI/CD** : HTML pour l'analyse humaine et JSON pour l'automatisation.
- **Contrôles inter-pages optionnels** : crawl borné pour tester les liens internes, les cibles canonical et la réciprocité hreflang.
- **Couverture explicite** : conforme, anomalie, informatif, partiel, manuel, non applicable ou erreur d'exécution.
- **Conçu pour évoluer** : les règles, traductions et référentiels sont séparés afin d'ajouter de nouveaux profils et contrôles sans casser les intégrations.

### Compatibilité 0.4.1

Lighthouse 13.6.0 reconnaît la directive d’extension `License:`. Le plugin la distingue des règles d’accès. Une réponse HTTP 429 de `robots.txt` ou `llms.txt` produit un diagnostic « contenu non vérifié ». Si Lighthouse reçoit déjà un 429 sur `robots.txt`, le plugin évite une nouvelle requête.

### Nouveautés 0.4.0

Le mode Advanced ajoute **Performance · LCP** au rapport Lighthouse. La métrique native et une chronologie en millisecondes permettent de rapprocher les candidats LCP des premiers défilements, y compris dans un carrousel hors écran. Une entrée utilisateur observée avant le défilement écarte le signal « défilement mandatory précoce ». Le diagnostic est informatif. Un scroll JavaScript et un recalage CSS peuvent produire la même observation.

Pour vérifier l’hypothèse, comparer plusieurs chargements dans les mêmes conditions, puis différer l’activation du snap jusqu’à l’approche du carrousel avec IntersectionObserver. Pour un carrousel déjà visible, tester l’activation après chargement ou interaction. Vérifier que le geste tactile reste utilisable. [Étude de cas de Gabriel](https://www.gabi77.com/no-lcp-scroll-snap-mandatory) · [Chrome et le recalage après changement de mise en page](https://web.dev/articles/snap-after-layout).

Avec `--crawl`, le rapport `audit.site.html` croise les URL des sitemaps lus, leur réponse HTTP, les redirections, les canonical et les directives Googlebot. Le budget de 20 pages inclut l’échantillon sitemap. Les contrôles de pagination suivent les ancres HTML `rel=next` et les paramètres successifs `p` ou `page`. Les nouveaux produits sont identifiés lorsque les deux pages exposent des identifiants Product en JSON-LD. Un bouton reconnu sans lien identifié appelle une vérification manuelle.

Le fichier facultatif `--profile profil.json` contient par exemple `[{"pathPrefix":"/produits/","indexable":true}]`. La première règle de préfixe applicable est utilisée. Pour comparer deux collectes sur la même URL de départ, ajouter `--baseline ancien/audit.site.json` (format 0.4+). Sans historique, la totalité des contrôles du premier passage reste disponible. Les profils et la comparaison utilisent les réponses du crawl CLI. En mode Basic, sitemap et politique robots restent non vérifiés.

```bash
npm run audit -- https://www.lemonde.fr/ --lang fr --crawl --output reports/premier
```

### Lire les priorités du rapport

![Conforme · Erreur · Avertissement · À vérifier · Information · Non vérifié](docs/status-fr.svg)

✓ Conforme · ✖ Erreur · ⚠ Avertissement · ◇ À vérifier · ⓘ Information · ? Non vérifié. Les exports conservent les codes de priorité.

Avec `--crawl`, ouvrir `audit.site.html` pour retrouver les destinations en erreur, les sources et ancres, les canonical et variantes à examiner, les métadonnées répétées et la couverture observée. `audit.site.json` conserve les preuves détaillées. Le contrôle de llms.txt utilise la réponse collectée par Lighthouse.

### Basic ou Advanced ?

| Fonction | Basic | Advanced |
|---|:---:|:---:|
| Audits SEO/GEO sur la page | ✅ | ✅ |
| Catégories Lighthouse dédiées | ✅ | ✅ |
| Français / anglais | ✅ | ✅ |
| HTML initial | ✅ | ✅ |
| Collecte personnalisée | — | ✅ |
| Comparaison initial / rendu | — | ✅ |
| robots.txt | — | ✅ |
| Sitemaps XML | — | ✅ |
| llms.txt | — | ✅ |
| Performance · LCP et chronologie des défilements | — | ✅ |
| Synthèse de couverture avancée | — | ✅ |
| Nombre d'audits | **34** | **42** |

Le mode **Advanced** est le mode par défaut du lanceur `lighthouse-seo-geo`. Le mode **Basic** est préférable lorsque l'on veut rester au plus proche du mécanisme standard des plugins Lighthouse ou éviter les requêtes complémentaires.

## Version et compatibilité

La version actuelle du projet est **0.4.1**. Il s'agit d'une première version fonctionnelle : l'API, les règles et le format de rapport sont déjà testés, mais le projet n'est pas encore considéré comme une version 1.0 stable et n'est pas encore publié sur npm.

Compatibilité actuellement validée :

- Node.js **22.19 ou supérieur** ;
- Lighthouse **13.6.0** ;
- Chrome ou Chromium installé localement ;
- exécution Linux/macOS/Windows possible dès lors que Chrome est accessible ;
- `CHROME_PATH` permet de déclarer explicitement l'exécutable Chrome ;
- `--no-sandbox` reste une option explicite pour certains conteneurs.

Une montée de version de Lighthouse doit être accompagnée des tests d'intégration afin de vérifier les API de plugin, les gatherers et le rendu des rapports.

### Installer une version précise

Après validation des tests sur `main`, la CI crée un tag Git annoté à partir de la version du `package.json` : `0.4.1` donne `v0.4.1`. Les commits suivants qui conservent la même version laissent ce tag sur le commit déjà marqué.

Une fois le tag disponible sur GitHub :

```bash
git clone --branch v0.4.1 --depth 1 https://github.com/gabi77/plugin-lighthouse-seo-geo.git
cd plugin-lighthouse-seo-geo
npm ci
node bin/lighthouse-seo-geo.js --version
```

## Aperçu visuel

Les visuels ci-dessous sont **générés automatiquement par la CI à partir des pages de test locales du projet**. La synthèse générale utilise les scores du rapport JSON Lighthouse réel ; les vues détaillées sont des captures du rapport HTML. Aucun site client n'est utilisé.

### Vue générale du rapport

![Vue générale Lighthouse SEO et GEO](docs/screenshots/report-overview-fr.svg)

Le rapport conserve la catégorie SEO native de Lighthouse et ajoute les catégories **SEO avancé** et **GEO**. La configuration Advanced ajoute **Performance · LCP**.

<details>
<summary><strong>Voir la catégorie SEO avancé</strong></summary>

![Catégorie SEO avancé](docs/screenshots/seo-advanced-fr.png)

</details>

<details>
<summary><strong>Voir la catégorie GEO</strong></summary>

![Catégorie GEO et diagnostics IA](docs/screenshots/geo-category-fr.png)

</details>

<details>
<summary><strong>Voir le diagnostic robots.txt par moteur</strong></summary>

![Matrice robots.txt Google, Bing, OpenAI, Anthropic et Perplexity](docs/screenshots/robots-fr.png)

</details>

<details>
<summary><strong>Voir le diagnostic des sitemaps XML</strong></summary>

![Diagnostic sitemaps XML](docs/screenshots/sitemaps-fr.png)

</details>

<details>
<summary><strong>Voir le diagnostic facultatif llms.txt</strong></summary>

![Diagnostic llms.txt](docs/screenshots/llms-fr.png)

</details>

### CLI

![Aide de la CLI lighthouse-seo-geo](docs/screenshots/cli-fr.svg)

Les captures sont régénérées après une CI réussie sur `main`. Cela évite qu'un changement de règle, de traduction ou de rendu Lighthouse laisse une documentation visuelle obsolète.

## Installation et premier audit

Cloner ce dépôt avec un compte autorisé (le dépôt est privé), puis :

```bash
npm ci
npm run audit -- https://www.lemonde.fr/
```

Chrome/Chromium doit être installé. Si nécessaire, définir `CHROME_PATH` avec son chemin complet. Le script lance un navigateur éphémère, charge une seule page et écrit :

- `reports/audit.report.html` : rapport à ouvrir dans le navigateur ;
- `reports/audit.report.json` : résultats Lighthouse complets ;
- `reports/audit.findings.json` : constats normalisés et couverture explicite (conforme au contrôle, anomalie, informatif, partiel, manuel, non applicable) ;
- `reports/audit.site.html` et `reports/audit.site.json` : synthèse lisible et preuves du crawl. La CLI les produit avec `--crawl`, `--crawl-pages`, `--profile` ou `--baseline`. Un profil ou une comparaison seuls limitent la collecte à l’URL de départ.

Une nouvelle exécution remplace ces fichiers. Pour conserver plusieurs audits :

```bash
npm run audit -- https://www.lemonde.fr/ --output reports/lemonde
npm run audit -- https://www.lemonde.fr/ --basic --output reports/lemonde-basic
```

`--basic` active uniquement les plugins, sans requête complémentaire vers robots.txt, les sitemaps ou llms.txt ni collecte personnalisée. Pour un conteneur qui l’exige, `--no-sandbox` est disponible explicitement ; il n’est pas activé par défaut. Les pages et extraits audités figurent dans les rapports : ne pas publier un rapport d’une page privée sans le vérifier.

Le mode avancé est limité aux navigations Lighthouse. Il ne s’injecte pas automatiquement dans l’interface DevTools de Chrome ou dans PageSpeed Insights.

## Deux usages : CLI dédiée et plugin Lighthouse

**1. CLI dédiée**, depuis le dépôt après `npm ci` :

```bash
node bin/lighthouse-seo-geo.js https://www.lemonde.fr/ --lang fr --mode advanced
node bin/lighthouse-seo-geo.js https://www.lemonde.fr/ --lang en --mode basic
node bin/lighthouse-seo-geo.js --help --lang fr
```

Pour disposer de la commande depuis n’importe quel dossier, exécuter `npm link` dans le dépôt, puis :

```bash
lighthouse-seo-geo https://www.lemonde.fr/ --lang fr --output reports/lemonde
lighthouse-seo-geo --help --lang en
lighthouse-seo-geo --version
```

Le dossier des exécutables globaux npm doit être dans le `PATH` et accessible en écriture pour `npm link`. L’exécution avec `node` reste disponible sans installation globale. Conserver le dépôt et ses dépendances : la commande liée les utilise. Le paquet n’est pas encore publié sur npm ; ne pas supposer qu’un `npx lighthouse-seo-geo` téléchargera ce projet.

`npm run audit -- <URL> ...` reste compatible. Les options peuvent précéder ou suivre l’URL. `--mode advanced` (défaut) active les 42 audits et les fichiers du site ; `--mode basic` active les 34 audits des plugins ; `--basic` reste un alias. Les deux modes prennent en charge `--lang fr|en`.

**2. Plugin dans Lighthouse**, depuis le dépôt :

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --locale=fr
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --locale=en-US
```

Les deux usages partagent les mêmes règles. Le lanceur dédié ajoute l’export normalisé `audit.findings.json` aux rapports HTML/JSON ; Lighthouse direct utilise ses options de sortie natives. Chrome/Chromium est requis dans les deux cas.

Codes de sortie CLI : `0` audit terminé, `1` paramètres/lancement/exécution interrompue, `2` rapport contenant un audit en erreur d’exécution. Une anomalie SEO ou un score faible ne fait pas sortir automatiquement en erreur.

## Crawl inter-pages optionnel

Le rapport Lighthouse reste centré sur l’URL auditée. Pour les contrôles qui nécessitent plusieurs pages, la CLI dispose maintenant d’un **crawl borné et optionnel**.

```bash
# Valeur par défaut : 20 pages, profondeur 1
lighthouse-seo-geo https://www.lemonde.fr/ --crawl --output reports/lemonde

# Réglage personnalisé
lighthouse-seo-geo https://www.lemonde.fr/ --crawl-pages 10 --crawl-depth 2 --output reports/lemonde
```

Le réglage par défaut de `--crawl` est volontairement limité à **20 pages** et une profondeur de **1**. Le nombre de pages est ajustable entre **1 et 20** avec `--crawl-pages`, et la profondeur entre **0 et 3** avec `--crawl-depth`.

Le fichier `audit.site.json` contrôle uniquement les pages HTTP(S) de la **même origine** effectivement visitées :

- liens internes retournant un statut HTTP d’erreur ;
- accessibilité des cibles canonical et détection des canonical qui redirigent ;
- réciprocité hreflang sur les pages cibles ;
- URL non vérifiées parce qu’elles dépassent les limites du crawl ;
- similarité de contenu inter-pages par shingles/Jaccard, avec seuil de revue à 85 % sans prétendre à une pénalité moteur ;
- cohérence des entités JSON-LD répétées portant le même `@id`.

Les cibles canonical ou hreflang externes sont signalées mais ne sont pas visitées automatiquement. Le crawl applique également un timeout, une taille maximale par page, une limite de redirections et une limite de liens analysés par page.

## Langue du rapport

```bash
npm run audit -- https://www.lemonde.fr/ --lang fr --output reports/lemonde-fr
npm run audit -- https://www.lemonde.fr/ --lang en --output reports/lemonde-en
```

Le lanceur utilise le français par défaut. `--lang en` traduit les catégories, titres, descriptions, colonnes, observations et conseils, dans les rapports HTML et JSON. Le contenu de la page cité comme preuve reste dans sa langue d’origine. Avec Lighthouse directement, utiliser `--locale=fr` ou `--locale=en-US`. L’API `auditUrl(url, {language: 'en'})` permet le même choix sans variable globale.

Les identifiants des audits et les codes `status`/`coverage` du JSON normalisé restent stables dans les deux langues pour préserver les intégrations : `conforme-au-controle`, `anomalie`, `informatif`, `partiel`, `manuel`, `non-applicable`, `erreur-execution`. Les textes du rapport et son champ `language` indiquent la langue choisie.

## Fichiers du site — mode avancé

| Fichier | Contrôles | Limites et interprétation |
|---|---|---|
| `robots.txt` | Statut HTTP, lignes et groupes User-agent, chemins, directives Google non reconnues, déclarations Sitemap, autorisations par robot | 8 s, 500 Kio, 5 redirections de même origine. Fichier absent : aucune pénalité. |
| Sitemaps XML | Déclarations de robots.txt, `/sitemap.xml` et `/sitemaps.xml`, index, gzip, XML/espace de noms, URL absolues, doublons, fragments, dates `lastmod`, présence de la page auditée | 6 fichiers au total, profondeur 1, 2 Mio décompressés par fichier, 8 s et 5 redirections par récupération. Les fichiers externes ou dépassant ces limites restent non vérifiés. |
| `llms.txt` | Recherche à `/llms.txt`, titre initial H1, analyse Markdown et liens HTTP(S) | Facultatif, hors score ; les liens ne sont pas visités. Aucune garantie de référencement ou de citation IA. |

Les trois diagnostics restent hors score. Les sitemaps n’ont pas de nom imposé : une absence aux chemins usuels ne prouve pas une absence globale. Le diagnostic XML examine le fichier. En mode Advanced avec crawl, la CLI visite aussi un échantillon de ses URL dans le budget de pages configuré. Les extensions images et vidéo restent hors périmètre. Les limites de cet outil sont distinctes des limites Google de 50 000 entrées / 50 Mo non compressés. Les erreurs de collecte et les lignes problématiques sont documentées dans le rapport.

Références : [robots.txt — Google](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec), [sitemaps — Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [proposition llms.txt](https://llmstxt.org/), [fonctionnalités IA — Google](https://developers.google.com/search/docs/appearance/ai-features).

## Précision des diagnostics

Le [référentiel complet](docs/rules.md) détaille chaque règle, son périmètre, sa pondération et sa documentation officielle. Dans le rapport, les constats exposent la preuve, la valeur attendue, la nature du contrôle, la correction et un lien vers la référence. Pour le JSON-LD, les chemins de propriétés et la ligne du bloc sont indiqués. Une exigence de résultat enrichi est distinguée d’une recommandation ou d’une heuristique. Les liens W3C, OpenAI ou RFC sont conservés lorsque ce sont les sources appropriées.

## Contrôles

| Catégorie | Audit | Nature |
|---|---|---|
| SEO | Titres multiples dans le `<head>` | Poids 2 si applicable ; absence simple traitée par Lighthouse |
| SEO | Descriptions multiples dans le HTML initial | Poids 1 si applicable ; absence simple traitée par Lighthouse |
| SEO | Canonical HTML locale | Noté si déclarée, poids 2 |
| SEO | Statut HTTP et directives d’indexation Googlebot | Noté, poids 3 |
| SEO | Structure H1–H6 | Informatif |
| SEO | Liens HTML et libellés | Informatif |
| SEO | Langue HTML | Informatif, hors score |
| SEO | Déclarations hreflang locales | Noté si applicable, poids 1 |
| SEO | Syntaxe JSON des blocs JSON-LD | Noté si applicable, poids 2 |
| SEO | Types JSON-LD et conseils par profil | Informatif |
| GEO | Prérequis locaux d’indexation Google | Renvoi au diagnostic SEO, hors score GEO |
| GEO | Absence de désactivation totale des extraits Google | Noté, poids 1 |
| GEO | Inventaire des restrictions d’extraits par agent | Informatif |
| GEO | Entités d’identité Person / Organization / LocalBusiness / WebSite / ProfilePage | Informatif |
| GEO | Relations entre entités JSON-LD et références @id | Informatif |
| GEO | Cohérence auteur / éditeur pour Article | Informatif |
| GEO | Dates éditoriales et ordre datePublished/dateModified | Informatif |
| GEO | Images, vidéos, ImageObject et VideoObject | Informatif |
| GEO | Identification du contenu principal | Informatif |
| GEO | Contrôles interactifs / agent-readiness | Informatif |
| GEO | Directives Bing/Copilot pouvant limiter citations ou grounding | Informatif |
| GEO | Qualité, valeur propre, faits et sources du contenu | Manuel |
| GEO avancé | Matrice robots Search / grounding / training / user-fetch | Informatif |
| GEO avancé | Texte HTML initial et texte rendu | Informatif |
| SEO | Contradictions robots entre HTML et HTTP | Diagnostic |
| SEO | Valeurs max-snippet / max-image-preview / max-video-preview | Noté si applicable |
| SEO | Canonical HTML / en-têtes Link | Noté si applicable |
| SEO | Emplacement canonical et recommandation d’URL absolue | Noté ; URL relative = avertissement |
| SEO | Référence hreflang à la page elle-même | Diagnostic |
| SEO | Alternatives textuelles des images | Revue contextualisée |
| SEO | Ancres génériques | Heuristique, hors score |
| SEO | Contexte JSON-LD et limites d’interprétation | Diagnostic |
| SEO | Champs de base Product | Validation partielle documentée |
| SEO | Prix Offer / AggregateOffer | Noté si vérifiable |
| SEO | Champs BreadcrumbList | Noté si applicable |
| SEO | Recommandations Article | Hors score |
| SEO avancé | Syntaxe et récupération robots.txt | Diagnostic |
| SEO avancé | Découverte et structure des sitemaps XML | Diagnostic |
| GEO avancé | llms.txt facultatif | Diagnostic |
| SEO avancé | Métadonnées initiales / rendues | Diagnostic |
| GEO avancé | Synthèse HTTP / robots / noindex et couverture | Diagnostic |
| Performance · LCP | Chronologie des candidats LCP et des premiers défilements | Informatif, mode Advanced |

Les règles analysent le **HTML initial** sauf mention explicite du rendu. Les lignes indiquées correspondent au document initial, pas au DOM après JavaScript. Les tableaux sont limités à 200 éléments avec avertissement en cas de dépassement.

## Interpréter les scores

Le profil est celui d’une **page publique destinée à l’indexation**. Un `noindex` légitime sur une page de compte, de panier ou de staging échouera donc au contrôle d’indexabilité : ce n’est pas une recommandation de le retirer sans contexte.

L’indexabilité Google est notée une fois en SEO avancé. Le volet GEO renvoie à ce diagnostic et sa note mesure uniquement les directives d’extraits Google. Une note de 100 peut donc coexister avec un blocage d’indexation. Les notes antérieures à 0.3.0 utilisent un autre barème.

Aucun quota de mots, de H1, de FAQ, de sources externes ou de longueur de titre n’est imposé. L’absence de `llms.txt` n’est pas pénalisée. Les dates/auteurs sont contextualisés ; leur absence dans le JSON-LD ne prouve pas leur absence sur la page. Les champs suggérés pour Product, Article ou Organization ne constituent pas une validation exhaustive des résultats enrichis.

Un fichier robots inaccessible, trop volumineux, un challenge HTML, une erreur réseau ou une redirection inter-origine produisent **« Non vérifié »**. La collecte envoie un User-Agent de diagnostic propre, sans usurper un robot et sans cookies de navigateur. Une réponse 404/410 est traitée comme absence de règles. Ce diagnostic ne prouve pas que le WAF autorise les IP réelles des robots. Les politiques de recherche et d’entraînement sont indépendantes : bloquer GPTBot, ClaudeBot ou Google-Extended n’est pas pénalisé comme un échec GEO. Le JSON normalisé expose aussi `geoCoverage` par familles de contrôles sans en faire un score prédictif.

## Utilisation Lighthouse directe

Depuis le dépôt après `npm ci` :

```bash
npx lighthouse https://www.lemonde.fr/ --config-path=./config/basic.js --output=html --output=json --output-path=./reports/basic
npx lighthouse https://www.lemonde.fr/ --config-path=./config/advanced.js --output=html --output=json --output-path=./reports/advanced
```

Créer le dossier de sortie auparavant si nécessaire. Les deux plugins sont de véritables modules npm locaux : `lighthouse-plugin-seo-advanced` et `lighthouse-plugin-geo-audit`. Ils partagent `lighthouse-seo-geo-core`. **Ils ne sont pas encore publiés sur npm** ; utiliser le dépôt et ses workspaces. Le verrou npm garantit la version testée. La configuration avancée compose leurs audits directement afin d’ajouter les huit diagnostics supplémentaires du mode Advanced.

## Développement et tests

```bash
npm test
npm run test:integration
npm run test:cli
```

Le test d’intégration démarre un serveur local et exécute réellement Lighthouse/Chrome sur une page correcte, une page incorrecte et les plugins sans collecte avancée, dans les deux langues. Une septième navigation vérifie la capture du défilement d’un carrousel hors écran. Deux navigations supplémentaires vérifient le HTTP 429 en français et en anglais. Le test vérifie les catégories, les 42/34 audits, les erreurs de collecte, les scores, le contenu ajouté par JavaScript et la séparation Search / entraînement / accès utilisateur dans la matrice des robots IA. En conteneur uniquement, on peut définir `CHROME_NO_SANDBOX=1` pour ce test.

La CI GitHub exécute les tests et conserve les rapports d’intégration comme artifacts pendant 7 jours. Aucune publication npm ni déploiement automatique.

Structure :

- `packages/core/` : analyse HTML, règles, conversion en audits Lighthouse et robots.txt ;
- `packages/seo/`, `packages/geo/` : entrées de plugins et audits ;
- `config/`, `gatherers/` : configurations et collecte complémentaire ;
- `scripts/` : exécution et intégration ;
- `test/` : cas limites et pages de référence.

Pour ajouter une règle, modifier `packages/core/rules.js` ou `packages/core/detailed-rules.js`, écrire les tests, compléter les traductions dans `packages/core/i18n/en.json`, puis exécuter `npm run build` pour régénérer les modules anglais, les plugins et les référentiels. Ne pas modifier directement les dossiers `en/` générés. La génération traduit uniquement les littéraux du code, jamais les preuves extraites d’une page. Les règles doivent citer leur documentation officielle et distinguer exigences, recommandations et heuristiques.

## Périmètre et limites réelles

Plusieurs points précédemment présentés comme des limites sont déjà traités :

- **JavaScript** : Lighthouse exécute la page et le plugin compare déjà le HTML initial avec le contenu et les métadonnées rendus ;
- **données structurées** : le JSON-LD est déjà contrôlé sur la syntaxe, le contexte et plusieurs profils, notamment `Product`, `Offer`, `AggregateOffer`, `BreadcrumbList` et `Article` ;
- **canonical** : les déclarations HTML et HTTP sont déjà comparées ; avec le crawl optionnel, la cible canonical de même origine peut maintenant être visitée et son statut vérifié ;
- **hreflang** : les déclarations locales sont déjà vérifiées ; avec le crawl optionnel, le lien de retour peut maintenant être contrôlé sur les pages de même origine ;
- **liens cassés** : avec le crawl optionnel, les liens internes effectivement visités sont vérifiés par leur statut HTTP.

Les limites restantes sont plus précises :

- le crawl reste **borné** : 20 pages par défaut, configurable de 1 à 20 ; il ne remplace pas un crawler massif de plusieurs milliers de pages ;
- le plugin ne clique pas automatiquement sur une CMP, ne remplit pas de formulaire, ne se connecte pas et n’interagit pas avec toutes les iframes ;
- les contrôles Schema.org ne constituent pas une certification exhaustive de tous les types et ne peuvent pas vérifier la véracité métier des données ;
- le plugin peut vérifier qu’une cible canonical répond correctement, mais il ne peut pas connaître **la canonical finalement retenue par Google** sans données Search Console ;
- il peut analyser les directives publiques d’exploration et d’indexation, mais ne peut pas prouver qu’un robot Google, Bing ou IA a réellement crawlé ou indexé l’URL sans journaux ou API externes ;
- la compatibilité est actuellement validée avec Lighthouse **13.6.0** et doit être retestée lors d’une montée de version.

### Évolutions prévues

Les prochaines extensions pertinentes sont désormais :

- profils de données structurées supplémentaires, notamment **LocalBusiness** et d’autres types Google ;
- crawl hreflang multi-origines uniquement en mode explicitement autorisé ;
- intégrations optionnelles Search Console ou journaux WAF/CDN lorsque les accès sont disponibles.

## Références

- [Plugins Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/plugins.md)
- [Prérequis techniques Google](https://developers.google.com/search/docs/essentials/technical)
- [Fonctionnalités IA et sites web](https://developers.google.com/search/docs/appearance/ai-features)
- [Robots OpenAI](https://developers.openai.com/api/docs/bots)
- [Données structurées Google](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [RFC 9309 — robots.txt](https://www.rfc-editor.org/rfc/rfc9309)

Licence MIT, voir [LICENSE](./LICENSE).
