# Validation de la V1

Validation réalisée avec Lighthouse 13.5.0 et Chromium 153.

## Tests automatisés

- 13 tests unitaires réussis.
- Trois exécutions Lighthouse locales réussies : page conforme, page volontairement incorrecte et plugins seuls.
- 18 audits personnalisés avec collecte avancée ; 16 en mode plugins seuls.
- Vérification des scores, des erreurs de collecte, du contenu ajouté par JavaScript et de la distinction entre robots de recherche et d’entraînement.

## Reproduire les tests

```bash
npm ci
npm test
npm run test:integration
```

Chrome ou Chromium doit être installé. Les rapports locaux sont générés dans `reports/`, dossier exclu du suivi Git.

## Exemple d’utilisation sur un site public

```bash
npm run audit -- https://www.lemonde.fr/ --output reports/lemonde
```

Cette commande est un exemple d’utilisation, pas un résultat d’audit déjà réalisé sur ce site.

Les scores portent uniquement sur les contrôles implémentés. Ils ne prédisent ni classement ni citation dans une réponse IA.
