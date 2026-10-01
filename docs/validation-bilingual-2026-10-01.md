# Validation — 1 octobre 2026

- Node.js 24.19.0, Lighthouse 13.5.0, Chromium local.
- 59 tests unitaires réussis : règles SEO/GEO, équivalence des scores français/anglais, isolation des langues, conservation des preuves, robots.txt, XML, gzip, dates, Markdown et limites de collecte.
- Six exécutions réelles Chrome/Lighthouse réussies sur les fixtures locales : page correcte, page incorrecte et mode simple, chacune en français et en anglais.
- 41 audits personnalisés en mode avancé ; 34 en mode simple. Aucun audit personnalisé en erreur d’exécution.
- Titres, catégories, colonnes et export de couverture vérifiés dans les deux langues. Rapports HTML et JSON générés.
- Découverte d’un sitemap XML et absence facultative de llms.txt vérifiées en intégration ; llms.txt présent, index XML, gzip, erreurs et budgets vérifiés avec réponses contrôlées dans les tests unitaires.
- Les exemples Le Monde sont des commandes d’utilisation ; aucun test sur ce site n’est revendiqué.

Commandes : `npm run build`, `npm test`, `CHROME_PATH=/chemin/chromium CHROME_NO_SANDBOX=1 npm run test:integration` (option sans sandbox utilisée dans le conteneur uniquement).

La CI rejoue la génération, vérifie l’absence de différences, puis lance les tests unitaires et les six intégrations. Les résultats ci-dessus correspondent également au workflow GitHub Actions validé sur `main` pour la version 0.2.0.
