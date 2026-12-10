# Stabilisation et validation de la v1.0.0

[English](stability.en.md)

La migration vers Lighthouse 13.8.0 et les 35/40 audits ont été validés par les PR #33 et #34. La stabilisation doit conserver les pondérations natives et distinguer les constats non vérifiés des erreurs.

## Reproduire les mesures

Avec Node.js >=22.19, Chrome/Chromium et les dépendances installées dans chaque checkout :

```sh
npm run measure:stability -- --reference /chemin/checkout-reference
npm run measure:stability -- --reference /chemin/checkout-reference --public-smoke
```

La référence CI est le commit b9fdb8f, issu de la fusion de la PR #34. Le même serveur local fournit trois pages reproductibles : générique, fiche produit, article. Un processus Node distinct est lancé par version, page et mode. Le rapport `reports/stability-benchmark.json` expose le temps mural d'audit, le pic RSS du processus Node (Kio sur Linux), les erreurs et la différence avec la référence. La mémoire des processus Chrome n'est pas incluse. Une seule observation par combinaison n'établit pas une amélioration statistiquement robuste : répéter pour étudier la variabilité. Aucun seuil de performance arbitraire ne sert de verdict SEO.

La CI vérifie aussi des preuves réelles du navigateur pour les avis et les champs chronologiques facultatifs. Les tests de compatibilité et le build des sources bilingues restent obligatoires. Les captures FR/EN sont générées depuis les rapports de test, pas depuis une illustration simulée.

## Sites publics

L'option `--public-smoke` effectue un audit Basic séquentiel sur trois pages publiques, sans crawl inter-pages ni profils d'agents. Les refus, délais et erreurs externes sont consignés comme observations non vérifiées et ne sont pas contournés. Ces essais ne sont pas un test de charge et ne permettent pas de conclure à l'indexation. La validation Advanced reproductible utilise les fixtures locales.

## Conditions de publication

- Tests unitaires, intégration Chrome/CLI, sources générées et captures réussis.
- Benchmark local terminé et résultats examinés ; erreurs des sites publics analysées.
- Documentation et numéros de version synchronisés.
- Fusion dans main après validation ; le workflow de publication existant crée le tag et la release.

La présence du protocole ne constitue pas un résultat de mesure. Les résultats sont fournis par les artefacts GitHub Actions.
