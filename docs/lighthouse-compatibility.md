# Compatibilité Lighthouse / Lighthouse compatibility

| Lighthouse | Statut / Status |
| --- | --- |
| 13.6.0 | Historique avant 1.0.0 ; non validé pour le code actuel / Historical, not validated for current code |
| 13.8.0 | Version revue et épinglée / Reviewed and pinned |
| Autres versions / Other versions | Non validées / Not validated |

Les quatre packages déclarent exactement la version Lighthouse revue. Le plugin utilise notamment des interfaces internes de localisation et de collecte ; une plage permissive ne constitue donc pas une garantie de compatibilité. Node.js >=22.19 reste requis.

All four workspace packages declare the exact reviewed Lighthouse version. The plugin uses internal localization and collection interfaces; an unrestricted compatible-major range is not evidence of compatibility. Node.js >=22.19 is required.

## Procédure de mise à niveau / Upgrade procedure

1. Update the root development dependency, all four peer dependencies and the npm lockfile together.
2. Review native audit IDs, category weights and the coverage registry against the new Lighthouse configuration; generate and review a new native coverage fixture.
3. Review internal imports, artifact contracts, localization and report rendering APIs.
4. Run npm ci, npm run build, npm test, npm run test:integration and npm run test:cli; inspect FR/EN and Basic/Advanced JSON and HTML outputs and native CWV scores.
5. Update the reviewed version, documentation and migration changelog only after successful validation.

Do not override npm peer dependency checks as a supported installation method. This change intentionally narrows the declared compatibility; it does not claim that every other Lighthouse version necessarily fails.

## Validation des packages / Package validation

The release package contract test checks the root and all four workspace manifests against the lockfile, including synchronized versions, exact Core dependencies, reviewed Lighthouse peer dependencies, Node engines, workspace links, entry-point existence and the installed public metadata API. It runs in npm test before the integration checks and the main-branch release workflow. This test is read-only and does not change versions, create a tag or publish packages. Workspace validation is not equivalent to testing packed tarballs in a clean external installation; that remains a separate release check. The current workflow publishes a GitHub release, not an npm registry release.

## Installation isolée / Isolated installation

Run node scripts/test-packed-packages.js after npm ci and npm run build. The script packs the four workspaces into a temporary directory, installs the resulting local tarballs and the reviewed Lighthouse version in a new consumer project, imports every registered standalone plugin audit and checks the public metadata API. Installation scripts are disabled, no registry publication occurs, and the temporary directory is removed in finally. CI requires this smoke test before the release job. It tests installed module resolution and metadata, not a complete Chrome audit from the packed distribution; the existing repository integration tests cover full navigation. The root CLI and advanced gatherers remain repository-level components, outside these four tarballs.
