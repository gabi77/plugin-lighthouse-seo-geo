# Migration 1.0.0 → 2.0.0 (préparation)

Ce document décrit le contrat de la future version 2.0.0, pas une release publiée. Les rapports historiques restent lisibles avec leur adaptateur historique.

## Compatibilité

Node.js ≥ 22.19, Lighthouse 13.8.0 exactement. Le registre de couverture de v1.0.0 et celui de cette branche contiennent les mêmes 40 identifiants actifs et les mêmes poids. Basic expose 35 audits personnalisés, Advanced 40. Aucun changement de pondération SEO entre ces deux révisions. Les catégories natives restent propriétaires de leurs scores. La catégorie AEO entièrement non pondérée est désormais représentée par score=null (non notée), et non zéro.

| Contrat | 1.0.0 | 2.0.0 cible |
|---|---|---|
| Version plugin dans le LHR | absente | seoGeo.pluginVersion |
| Version du contrat LHR | absente | seoGeo.schemaVersion = 3.2.0 |
| Mode | à connaître côté appelant | seoGeo.mode |
| Findings schemaVersion | 1 | 1 (extension seoGeo obligatoire pour le contrat enrichi) |
| Preuves | libellés et champs historiques | champs structurés et niveaux d'action |
| AEO FAQ | lignes par paire | résumé des paires concordantes, détails des écarts |

## Intégration dans un outil externe

Après lighthouse(), appeler explicitement attachReportMetadata(lhr, mode), exporté par lighthouse-seo-geo-core. Cet enrichissement en place est idempotent. La CLI l'effectue automatiquement et régénère HTML et JSON. L'appel direct à Lighthouse sans post-traitement ne fournit pas ce contrat.

```js
import lighthouse, {generateReport} from 'lighthouse';
import {attachReportMetadata} from 'lighthouse-seo-geo-core';

const mode = 'advanced'; // doit correspondre à la configuration réellement utilisée
const result = await lighthouse(url, flags, config);
if (!result || result.lhr.runtimeError) throw new Error('Audit failed');
const lhr = attachReportMetadata(result.lhr, mode);
const json = JSON.stringify(lhr, null, 2);
const html = generateReport(lhr, 'html');
```

Le rendu direct ne comprend pas les annexes propres à la CLI. Les rapports sans seoGeo doivent rester identifiés comme historiques/non enrichis : ne pas leur attribuer une version ou un mode par déduction. Valider le LHR avec [son schéma](schemas/lhr-seo-geo-3.2.0.schema.json) et Findings enrichi avec [son schéma](schemas/findings-1.schema.json). Ne pas appliquer ces schémas aux anciens rapports. Traiter les versions inconnues explicitement.

## Affichage et actions

Utiliser actionLevel (fix, review, pass, info, unverifiable) pour les actions, coverage pour la portée, et scoreDisplayMode pour l'affichage du score. Les libellés traduits ne sont pas des clés métier. Une preuve locale observée ne garantit ni indexation ni citation. external-only sur une ligne indique une vérification externe hors périmètre, pas une correction nécessaire. Le score null n'est pas zéro.

Les lignes de preuve peuvent inclure question, answer, answerExcerpt, sourceType, matchType, property, selector, tagName, line, jsonLdEntityPath, jsonLdPropertyPath, entityTypes et schemaContextSupported. Ces champs sont facultatifs selon le diagnostic. Les sélecteurs concernent le HTML initial parsé ; line indique la ligne de l'élément ou du script, pas la position exacte d'une propriété JSON-LD. Les chemins JSON-LD sont des chemins internes, pas une promesse de compatibilité JSONPath. Échapper tout contenu de page avant affichage.

Pour FAQPage, lire matchedCount pour les concordances et ne pas supposer une ligne par paire. Pour data-nosnippet, geo-snippet-controls possède les extraits (240 points de code maximum) ; geo-bing-grounding-controls fournit une référence avec elementCount. evidenceReference.available indique l'existence de l'audit source, evidenceAvailable indique au moins une preuve correspondante, non l'exhaustivité. Ne pas répéter les extraits. Les rapports HTML natifs ne masquent pas automatiquement toutes les redondances.

relatedNativeAudits contient des identifiants dans le LHR et des objets {id, available, score, mode} dans Findings. Ne pas additionner leurs scores. Pour l'indexabilité, is-crawlable reste le verdict natif ; les champs agent, directiveTokens, origin, noindex et nofollow décrivent une déclaration locale, non une indexation constatée.

## Anciens identifiants

Ces six audits étaient déjà retirés avant 1.0.0. La nouveauté est le registre seoGeo.retiredAudits ; il ne crée pas de faux audits dans lhr.audits. Chaque entrée est deprecated, score=null, scoreDisplayMode=notApplicable. Utiliser availableReplacementAuditIds pour les remplacements réellement présents.

| Ancien audit | Remplacements |
|---|---|
| seo-language-details | html-has-lang, html-lang-valid |
| seo-link-details | link-text, crawlable-anchors, link-name |
| seo-image-alternatives | image-alt |
| seo-anchor-specificity | link-text |
| geo-agentic-readiness | agent-accessibility-tree, button-name, label, select-name |
| geo-indexability | seo-indexability-details, is-crawlable, http-status-code |

## Validation avant déploiement

- Vérifier les quatre packages synchronisés et le lockfile ; ne pas publier avant la validation finale.
- Tester les deux modes et langues, les rapports historiques, les références absentes, les preuves partielles et les scores null.
- Exécuter npm ci, npm run build, npm test, npm run test:integration et npm run test:cli, puis le validateur Python des schémas.
- Comparer les audits actifs par identifiant, pas par index de tableau ; conserver les résultats natifs.
- Les benchmarks documentaires montrent des gains sur des fixtures synthétiques, pas une accélération générale de Chrome. La fenêtre de chronologie dynamique est conservée.
- En cas de retour arrière, conserver la version du producteur et l'adaptateur correspondant à chaque rapport stocké.

Voir [le contrat détaillé](report-versioning.md) et [la compatibilité Lighthouse](lighthouse-compatibility.md).
