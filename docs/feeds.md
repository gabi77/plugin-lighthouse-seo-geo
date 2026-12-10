# RSS et Atom — découverte des flux (v0.12.0)

[English](feeds.en.md)

Le diagnostic GEO complémentaire repère les déclarations de syndication du HTML initial : éléments `link` dont le rel contient `alternate` et dont le type est `application/rss+xml` ou `application/atom+xml`. Il résout les URL en tenant compte de la première balise base, conserve la première déclaration par format et URL, et distingue les destinations de même origine des destinations externes. Il ne devine aucun chemin et ne télécharge aucun flux.

La CLI expose le résultat dans `audit.findings.json`, clé `feedDiscovery`, en Basic et Advanced, hors score et hors compteurs d'audits.

- `discovered` : une ou plusieurs destinations HTTP(S) déclarées, sans vérification distante.
- `not-declared` : aucune déclaration reconnue dans le HTML initial analysé.
- `partial` : au moins une déclaration inexploitable.
- `unverified` : collecte indisponible ou limite atteinte ; pas de conclusion négative.

Les compteurs de doublons et de déclarations inexploitées sont informatifs. Les URL avec identifiants sont exclues. Les fragments sont ignorés pour la déduplication. Limites : 5 millions de caractères HTML, 100 000 nœuds, 50 déclarations, 4 096 caractères par URL et 256 par titre. Les flux sont facultatifs ; leur présence ne prouve ni disponibilité, ni fraîcheur, ni utilisation par un agent IA. Le contrôle HTTP et l'analyse XML sont hors du périmètre de cette première étape.

Référence : [HTML Living Standard — alternate](https://html.spec.whatwg.org/multipage/links.html#link-type-alternate).
