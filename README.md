# Lighthouse SEO & GEO

Première version : **18 audits complémentaires**, rapports en français, deux catégories Lighthouse et une collecte avancée facultative. Compatible avec Node.js **22.19+** et testé avec Lighthouse **13.5.0**.

## Installation et premier audit

Cloner ce dépôt avec un compte autorisé (le dépôt est privé), puis :

```bash
npm ci
npm run audit -- https://www.cap-adrenaline.com/
```

Chrome/Chromium doit être installé. Si nécessaire, définir `CHROME_PATH` avec son chemin complet. Le script lance un navigateur éphémère, charge une seule page et écrit :

- `reports/audit.report.html` : rapport à ouvrir dans le navigateur ;
- `reports/audit.report.json` : résultats structurés, preuves et recommandations.

Une nouvelle exécution remplace ces deux fichiers. Pour conserver plusieurs audits :

```bash
npm run audit -- https://www.cap-adrenaline.com/ --output reports/cap-adrenaline
npm run audit -- https://example.com/ --basic --output reports/example
```

`--basic` active uniquement les plugins, sans requête complémentaire vers robots.txt ni collecte personnalisée. Pour un conteneur qui l’exige, `--no-sandbox` est disponible explicitement ; il n’est pas activé par défaut. Les pages et extraits audités figurent dans les rapports : ne pas publier un rapport d’une page privée sans le vérifier.

Le mode avancé est limité aux navigations Lighthouse. Il ne s’injecte pas automatiquement dans l’interface DevTools de Chrome ou dans PageSpeed Insights.

## Contrôles

| Catégorie | Audit | Nature |
|---|---|---|
| SEO | Titre unique et non vide | Noté, poids 2 |
| SEO | Description unique et non vide | Noté, poids 1 |
| SEO | Canonical HTML locale | Noté si déclarée, poids 2 |
| SEO | Statut HTTP et directives d’indexation Googlebot | Noté, poids 3 |
| SEO | Structure H1–H6 | Informatif |
| SEO | Liens HTML et libellés | Informatif |
| SEO | Langue HTML | Noté, poids 1 ; bonne pratique HTML/accessibilité |
| SEO | Déclarations hreflang locales | Noté si applicable, poids 1 |
| SEO | Syntaxe JSON des blocs JSON-LD | Noté si applicable, poids 2 |
| SEO | Types JSON-LD et conseils par profil | Informatif |
| GEO | Prérequis locaux d’indexation Google | Noté, poids 3 |
| GEO | Absence de désactivation totale des extraits Google | Noté, poids 1 |
| GEO | Inventaire des restrictions d’extraits par agent | Informatif |
| GEO | Signaux d’identité auteur/organisation | Informatif |
| GEO | Dates éditoriales déclarées | Informatif |
| GEO | Pertinence, exactitude et sources du contenu | Manuel |
| GEO avancé | Politique robots.txt par robot | Informatif |
| GEO avancé | Texte HTML initial et texte rendu | Informatif |

Les règles analysent le **HTML initial** sauf mention explicite du rendu. Les lignes indiquées correspondent au document initial, pas au DOM après JavaScript. Les tableaux sont limités à 200 éléments avec avertissement en cas de dépassement.

## Interpréter les scores

Le profil est celui d’une **page publique destinée à l’indexation**. Un `noindex` légitime sur une page de compte, de panier ou de staging échouera donc au contrôle d’indexabilité : ce n’est pas une recommandation de le retirer sans contexte.

Le score SEO avancé mesure seulement les contrôles automatisables listés. Le score GEO mesure **deux prérequis Google observables** : réponse HTTP/directives d’indexation et autorisation des extraits. **100/100 ne signifie pas « optimisé pour toutes les IA »**, ni indexé, ni cité. Les diagnostics robots et les conseils éditoriaux ne participent pas à ce score. Le test d’indexabilité est volontairement rappelé dans les deux catégories.

Aucun quota de mots, de H1, de FAQ, de sources externes ou de longueur de titre n’est imposé. L’absence de `llms.txt` n’est pas pénalisée. Les dates/auteurs sont contextualisés ; leur absence dans le JSON-LD ne prouve pas leur absence sur la page. Les champs suggérés pour Product, Article ou Organization ne constituent pas une validation exhaustive des résultats enrichis.

Un fichier robots inaccessible, trop volumineux, un challenge HTML, une erreur réseau ou une redirection inter-origine produisent **« Non vérifié »**. La collecte envoie un User-Agent de diagnostic propre, sans usurper un robot et sans cookies de navigateur. Une réponse 404/410 est traitée comme absence de règles. Ce diagnostic ne prouve pas que le WAF autorise les IP réelles des robots. Les politiques de recherche et d’entraînement sont indépendantes : bloquer GPTBot n’est pas pénalisé.

## Utilisation Lighthouse directe

Depuis le dépôt après `npm ci` :

```bash
npx lighthouse https://example.com/ --config-path=./config/basic.js --output=html --output=json --output-path=./reports/basic
npx lighthouse https://example.com/ --config-path=./config/advanced.js --output=html --output=json --output-path=./reports/advanced
```

Créer le dossier de sortie auparavant si nécessaire. Les deux plugins sont de véritables modules npm locaux : `lighthouse-plugin-seo-advanced` et `lighthouse-plugin-geo-audit`. Ils partagent `lighthouse-seo-geo-core`. **Ils ne sont pas encore publiés sur npm** ; utiliser le dépôt et ses workspaces. Le verrou npm garantit la version testée. La configuration avancée compose leurs audits directement afin d’ajouter les deux audits utilisant un gatherer personnalisé.

## Développement et tests

```bash
npm test
npm run test:integration
```

Le test d’intégration démarre un serveur local et exécute réellement Lighthouse/Chrome sur une page correcte, une page incorrecte et les plugins sans collecte avancée. Il vérifie les catégories, les 18/16 audits, les erreurs de collecte, les scores, le contenu ajouté par JavaScript et la distinction OAI-SearchBot/GPTBot. En conteneur uniquement, on peut définir `CHROME_NO_SANDBOX=1` pour ce test.

La CI GitHub exécute les tests et conserve les rapports d’intégration comme artifacts pendant 7 jours. Aucune publication npm ni déploiement automatique.

Structure :

- `packages/core/` : analyse HTML, règles, conversion en audits Lighthouse et robots.txt ;
- `packages/seo/`, `packages/geo/` : entrées de plugins et audits ;
- `config/`, `gatherers/` : configurations et collecte complémentaire ;
- `scripts/` : exécution et intégration ;
- `test/` : cas limites et pages de référence.

Pour ajouter une règle, ajouter sa définition dans `packages/core/rules.js`, une entrée d’audit dans le plugin concerné et des tests de réussite/échec/non-applicabilité. Les règles doivent citer leur documentation officielle et distinguer exigences, recommandations et heuristiques.

## Limites et suite possible

- Audit d’une URL, pas un crawler de site : pas de déduplication inter-pages, de vérification des liens cassés, ni de réciprocité hreflang.
- Canonical HTML uniquement : pas de validation de cible, de chaîne de redirections ou d’en-tête HTTP canonical.
- JSON-LD : syntaxe et inventaire ; Microdata/RDFa, schémas exhaustifs et cohérence factuelle restent à développer.
- Capture du texte principal rendu limitée à 200 000 caractères ; pas de clic, défilement, iframe ou interaction avec une CMP. La comparaison ne mesure pas la capacité réelle de chaque moteur à exécuter JavaScript.
- robots.txt : récupération limitée à 8 secondes, 500 Kio, 5 redirections de même origine. L’analyse déléguée à `robots-parser` reste à confronter à chaque implémentation de moteur pour les cas particuliers.
- HTTP et directives observés dans notre navigateur : pas d’accès aux journaux WAF/CDN, Search Console ou outils internes des moteurs.
- Compatibilité validée pour Lighthouse 13.5.0 ; toute montée de version doit relancer les tests d’intégration.

Prochaines extensions possibles : crawl limité de canonical/hreflang, profils Magento produit/catégorie, export des anomalies, historique de rapports et règles de validation des propriétés structurées par type.

## Références

- [Plugins Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/plugins.md)
- [Prérequis techniques Google](https://developers.google.com/search/docs/essentials/technical)
- [Fonctionnalités IA et sites web](https://developers.google.com/search/docs/appearance/ai-features)
- [Robots OpenAI](https://developers.openai.com/api/docs/bots)
- [Données structurées Google](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [RFC 9309 — robots.txt](https://www.rfc-editor.org/rfc/rfc9309)

Licence MIT, voir [LICENSE](./LICENSE).
