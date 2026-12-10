# Preuves complémentaires — Basic et Advanced

[English](advanced-evidence.en.md)

La configuration Basic expose 35 audits personnalisés, dont quatre diagnostics robots.txt/llms.txt réutilisant les artefacts natifs. Les trois packages standalone conservent leurs 31 règles. Advanced expose 40 audits, et conserve les collectes publiques, les sitemaps et le second chargement chronologique. Les nouveaux diagnostics sont des preuves hors score dans la CLI : `audit.findings.json` (advancedEvidence) et `audit.report.html`. Aucun changement des pondérations natives.

- JSON-LD : comparaison des propriétés explicitement interprétables de déclarations uniques avec un @id HTTP(S) identique, contexte Schema.org reconnu. Les contextes externes, identifiants absents, doublons et valeurs complexes non interprétées limitent la conclusion.
- Disponibilité du contenu : correspondances textuelles exactes de valeurs explicites (nom, titre, SKU), HTML initial et texte rendu ; ce n’est ni une mesure de visibilité à un instant donné ni une preuve de causalité JavaScript.
- Commerce : valeurs rendues et visibles rattachées à un identifiant d’offre unique ; prix et devise non déjà couverts par la comparaison initial/rendu, disponibilité sous forme de jeton Schema.org, SKU. Produit : SKU, note agrégée et nombre d’avis visibles comparés seulement pour un Product à identifiant explicite unique ; un groupe ProductGroup et une variante à références inverses différentes sont signalés pour revue. Les avis individuels, les variantes sans identifiant et les valeurs non comparables ne sont pas interprétés.
- AEO : paires FAQPage/QAPage initiales et passages candidats observés dans les sections rendues, sans clic. Les correspondances textuelles n’établissent pas la justesse sémantique ou la nécessité d’interagir.
- Dates : dates explicites dans des éléments time visibles et JSON-LD rattachés au même identifiant ; correspondance de dates du flux et du sitemap uniquement avec l’URL auditée. Publication et mise à jour séparées. Seuls les instants avec fuseau sont comparés ; les dates seules restent informatives.
- Ressources : réutilise les échecs Script/XHR/Fetch des artefacts natifs si une disparition de champ ou une réponse non retrouvée est observée. La coexistence ne démontre pas de causalité.
- WebMCP : contexte des formulaires déclaratifs, destination sans paramètres, méthode et identifiant Microdata explicite. Aucun formulaire ou outil exécuté, aucune conclusion de sécurité.

Collectes bornées : 100 blocs JSON-LD et 500 000 caractères, 2 000 objets visités, profondeur 64, 100 lignes par section, 100 questions et formulaires, 100 dates. Les limites produisent un résultat partiel lorsque détectées. Les rapports ne constituent pas une validation complète JSON-LD, une garantie d’indexation ou un score de visibilité IA.

## Profils HTTP facultatifs

La CLI Advanced accepte `--agent-probes`. L’option envoie des requêtes GET publiques identifiées par le produit LighthouseSeoGeoAudit et un jeton de profil de test, jamais comme un robot authentique. Une référence publique et au plus cinq profils de recherche, même URL, sans authentification ni redirection suivie. Plafond de 1 Mio par réponse, délai 3,5 s par requête et 12 s au total. Les profils interdits ou non vérifiés par robots.txt ne sont pas testés ; la politique propre au diagnostic doit également autoriser la requête. Arrêt après réponse de protection (401, 403, 429, 503). Ne pas utiliser pour contourner les règles d’accès. Les résultats décrivent seulement le client et le point de collecte ; les journaux CDN/WAF et IP authentiques restent nécessaires.

## Stabilisation

`--profile` et `--baseline` sont transmis séparément de `--output`. Les rapports historiques restent lisibles ; les entrées de baseline invalides sont rejetées. Le crawl ne retient plus le HTML brut ni les en-têtes après extraction ; le second chargement ne conserve pas de HTML supérieur à 5 millions de caractères. La chronologie ajoute SKU, note agrégée, nombre d’avis et date de modification quand une preuve explicite existe ; elle ne crée pas de pénalité pour une donnée facultative absente. La comparaison de texte normalise les deux documents une seule fois et examine au plus 300 champs candidats, avec état partiel si la limite est atteinte. [Protocole de validation et benchmark](stability.md).
