# RSS et Atom — découverte des flux (v0.12.0)

[English](feeds.en.md)

Le diagnostic GEO complémentaire repère les déclarations de syndication du HTML initial : éléments `link` dont le rel contient `alternate` et dont le type est `application/rss+xml` ou `application/atom+xml`. Il résout les URL en tenant compte de la première balise base, conserve la première déclaration par format et URL, et distingue les destinations de même origine des destinations externes. Il ne devine aucun chemin et ne télécharge aucun flux.

La CLI expose le résultat dans `audit.findings.json`, clé `feedDiscovery`, en Basic et Advanced, hors score et hors compteurs d'audits.

- `discovered` : une ou plusieurs destinations HTTP(S) déclarées, sans vérification distante.
- `not-declared` : aucune déclaration reconnue dans le HTML initial analysé.
- `partial` : au moins une déclaration inexploitable.
- `unverified` : collecte indisponible ou limite atteinte ; pas de conclusion négative.

Les compteurs de doublons et de déclarations inexploitées sont informatifs. Les URL avec identifiants sont exclues. Les fragments sont ignorés pour la déduplication. Limites : 5 millions de caractères HTML, 100 000 nœuds, 50 déclarations, 4 096 caractères par URL et 256 par titre. Les flux sont facultatifs ; leur présence ne prouve ni disponibilité, ni fraîcheur, ni utilisation par un agent IA. Le contrôle HTTP et l’analyse XML sont réservés au mode Advanced.

Référence : [HTML Living Standard — alternate](https://html.spec.whatwg.org/multipage/links.html#link-type-alternate).

## Collecte et fraîcheur (Advanced)

Après la mesure Lighthouse, la CLI vérifie au plus quatre URL distinctes de même origine, avec huit requêtes maximum (redirections incluses), trois redirections par URL, un délai de cinq secondes par requête et un budget global de quinze secondes. Les destinations externes ne sont jamais visitées, y compris via redirection. Aucun identifiant, cookie ou en-tête d’autorisation n’est envoyé. Le diagnostic utilise le User-Agent du plugin.

La lecture est bornée à 2 Mio reçus et décompressés, en UTF-8 ; les fichiers gzip sont acceptés dans ces limites. Le parseur XML saxes examine RSS 2.0 et Atom 1.0, sans DTD ni résolution d’entités externes, avec 2 000 entrées, 64 niveaux et 4 096 caractères par champ au maximum. Une collecte interrompue ne produit pas de statistiques trompeuses. L’inspection n’est pas une validation exhaustive des spécifications RSS/Atom.

Les identifiants sont comparés exactement (guid RSS, lien RSS en repli, id Atom). Les dates de publication RSS et Atom sont distinguées des dates de mise à jour Atom ; les dates futures sont signalées et exclues du calcul d’âge. Les dates non interprétées restent distinctes des dates absentes. Le parseur accepte un sous-ensemble explicite des formats RFC 822/2822 et RFC 3339, sans normaliser les dates calendaires impossibles. Aucun seuil universel de fraîcheur n’est imposé.

Résultats : `feedInspection` dans `audit.findings.json` et encart bilingue GEO dans `audit.report.html`. Basic affiche seulement les déclarations. Aucun score supplémentaire, ni promesse de visibilité dans les moteurs IA.

Références : [RSS 2.0](https://www.rssboard.org/rss-specification), [Atom RFC 4287](https://www.rfc-editor.org/rfc/rfc4287), [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339).
