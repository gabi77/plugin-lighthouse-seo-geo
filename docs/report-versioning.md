# Versionnement du rapport / Report versioning

The CLI JSON export and the result returned by auditUrl expose a top-level seoGeo object with pluginVersion (root package manifest), schemaVersion (semantic version of this metadata contract), and mode (basic or advanced). Native lighthouseVersion is unchanged.

Les rapports historiques sans seoGeo restent des rapports non versionnés : ne pas leur attribuer automatiquement un mode ou une version. Le consommateur doit gérer explicitement leur format historique.

The metadata addition is backward-compatible for consumers accepting additional properties. A breaking contract change requires a schema major increment and a migration guide. Additive optional fields require a schema minor increment; corrections to the contract require a patch increment. Plugin releases follow SemVer independently.

Scope: this initial implementation covers auditUrl and its JSON export. Direct use of the Lighthouse plugin/configuration and the LHR embedded in HTML do not yet expose these metadata. The existing findings JSON schemaVersion is independent and unchanged. No release version is bumped in this branch.
