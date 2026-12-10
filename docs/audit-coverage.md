# Politique de couverture — Lighthouse 13.8.0

Le plugin complète Lighthouse. Les catégories SEO, Accessibility et Agentic Browsing sont natives et actives dans les deux modes. Performance reste native en Advanced. Aucun outil WebMCP n'est exécuté par le plugin.

## Audits retirés du rapport courant

| Ancien identifiant | Contrôles natifs / remplacement |
|---|---|
| `seo-language-details` | `html-has-lang`, `html-lang-valid` |
| `seo-link-details` | `link-text`, `crawlable-anchors`, `link-name` |
| `seo-image-alternatives` | `image-alt` |
| `seo-anchor-specificity` | `link-text` |
| `geo-agentic-readiness` | `agent-accessibility-tree`, `button-name`, `label`, `select-name` |
| `geo-indexability` | `is-crawlable`, `seo-indexability-details` |

Les définitions historiques sont conservées dans le moteur, mais ne sont plus enregistrées dans le rapport. Les anciens JSON restent lisibles. Un identifiant retiré ne doit pas être recyclé.

## Notation

Les diagnostics suivants restent visibles pour leurs preuves détaillées, mais ne participent plus au score personnalisé : `seo-canonical-details`, `seo-canonical-http-consistency`, `seo-canonical-placement`, `seo-indexability-details`, `seo-hreflang-details`. Le score Lighthouse natif reste intact. Les anciens et nouveaux scores SEO avancés ne sont donc pas directement comparables.

Les audits natifs WebMCP inventorient les outils, évaluent la couverture des formulaires et valident les schémas. Le plugin ne les recrée pas. Leur disponibilité dépend du navigateur. Depuis 0.8.1, les périmètres complémentaires sont explicitement délimités :

| Audit personnalisé | Natif propriétaire | Apport propre |
|---|---|---|
| `geo-llms-file` | `llms-txt` | Destinations résolues, répétitions, placement du H1 quand présent ; aucune visite des liens |
| `geo-multimodal-readiness` | `image-alt` | Sources du HTML initial et entités multimédias, sans contrôle des alt |
| `seo-indexability-details` | `is-crawlable`, `http-status-code` | Directives propres à Googlebot combinées aux restrictions génériques ; diagnostic sans score |
| `geo-google-access-summary` | `is-crawlable`, `robots-txt`, `http-status-code` | Interaction entre blocage d’exploration et noindex ; limites de preuve |

Le JSON des constats référence les audits Agentic Browsing natifs sans les compter comme audits personnalisés. La validation sémantique complète reste une revue humaine.

## Évolution

Le registre de couverture et les tests vérifient les retraits, l'existence des audits natifs associés et la priorité des poids natifs. Une revue manuelle des implémentations est nécessaire à chaque mise à jour de Lighthouse : un test d'identifiants ne détecte pas tous les doublons fonctionnels.

Référence : [configuration native Lighthouse 13.8.0](https://github.com/GoogleChrome/lighthouse/blob/v13.8.0/core/config/default-config.js). [English](audit-coverage.en.md)

## Registre exhaustif

[Matrice de couverture](coverage-matrix.md) : les 40 identifiants personnalisés, une catégorie propriétaire, le mode d’exécution, le concept revu, les références natives, le périmètre et le poids. Un instantané versionné des catégories et poids natifs détecte les ajouts, retraits et changements de poids en CI. La cohérence canonical HTTP reste un diagnostic, Lighthouse collectant déjà les en-têtes HTTP Link. Une revue humaine reste nécessaire pour les changements sémantiques.

Revue 13.8.0 : `frame-title-unique` reste dans Accessibility natif (poids 0). Le diagnostic llms.txt complémentaire n’exige pas de type MIME Markdown et conserve uniquement les destinations, répétitions et placement de titre distincts des vérifications natives. Les artefacts WebMCP restent dépourvus d’annotations de sécurité.
