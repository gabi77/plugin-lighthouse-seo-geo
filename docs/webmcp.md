# WebMCP — observation complémentaire (v0.11.0)

Lighthouse 13.8.0 reste propriétaire de l'inventaire des outils enregistrés, de la couverture des formulaires et de la validité des schémas. Le plugin ne réimplémente pas ces audits.

Le premier complément compare les annotations déclaratives des formulaires dans le HTML initial (`toolname`, `tooldescription`) avec l'artefact natif `Inputs.forms` de la même navigation. Il figure dans `audit.findings.json`, clé `webMcpObservation`, hors des scores et des compteurs d'audits. Un encart HTML bilingue est également ajouté à la fin de `audit.report.html`.

- `initial-only` : nom observé seulement dans le HTML initial.
- `rendered-only` : nom observé seulement dans les formulaires collectés.
- `description-different` : descriptions différentes pour un nom unique des deux côtés.
- `partial` : correspondance ambiguë pour au moins un nom.
- `unverified` : artefact absent ou limite de collecte atteinte ; aucune comparaison sur un ensemble tronqué.
- `not-applicable` : aucune déclaration nommée dans les deux collections.

Les différences ne prouvent ni un défaut de WebMCP ni une cause JavaScript ; les périmètres des deux collectes peuvent différer (frames, DOM dynamique, timing). Le support navigateur est indiqué séparément. Une correspondance ne garantit pas l'enregistrement ou l'exécution effective d'un outil. Les descriptions ne sont pas exportées par ce diagnostic. Aucun outil n'est exécuté et aucune requête supplémentaire n'est effectuée.

Bornes : 5 millions de caractères HTML, 100 000 nœuds, 100 déclarations par collection, 256 caractères par nom et 4 096 par description. Les annotations incomplètes relèvent des contrôles natifs. Les modèles HTML inertes ne sont pas parcourus.

Références : [WebMCP Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/webmcp), [inventaire natif](https://developer.chrome.com/docs/lighthouse/agentic-browsing/registered-webmcp-tools), [validité native](https://developer.chrome.com/docs/lighthouse/agentic-browsing/webmcp-schema-validity).

## Contexte d’exposition

Le champ `exposureContext` indique le nombre de frames distinctes observées dans `WebMCP.tools` et les outils dont la frame n’est pas identifiée. Une frame distincte ne prouve pas une origine distincte ni un problème d’autorisation. Les annotations de sécurité ne figurent pas dans l’artefact Lighthouse 13.8.0 : elles restent explicitement non collectées. Au-delà de 1 000 outils, le contexte reste non vérifié.

La collecte native 13.8.0 déduplique les outils par nom et ne traite pas complètement leur cycle de vie par frame. Le nombre de frames est limité aux outils retenus dans l’artefact, pas à l’ensemble des frames de la page.
