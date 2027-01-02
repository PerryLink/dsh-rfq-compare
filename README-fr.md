# dsh-rfq-compare

[Apache-2.0](LICENSE) · DSH Plugin

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Zéro dépendance d'exécution, calcul en centimes entiers, aucun appel réseau
<!-- /automd:compat -->

![Carte de résultat dsh-rfq-compare](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## Vue d'ensemble

`dsh-rfq-compare` est un plugin local de comparaison de devis fournisseurs (RFQ) pour DeepSeek Harness. Il importe des devis CSV ou JSON multi-fournisseurs, convertit les prix en centimes entiers CNY, classe la meilleure et la deuxième meilleure offre par article avec écarts de prix et plages de délais, signale les devis sous le coût, hors budget ou expirés sans les exclure automatiquement, et exporte un CSV comparatif avec empreinte SHA-256.

## Démarrage rapide

1. Installer le plugin :

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. Configuration minimale (`cordis.patch.yml`, aucune clé de plugin requise) :

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. Vérifier avec l'exemple inclus :

```sh
node samples/quickstart/run.mjs --check
```

Désinstallation : `dsh plugin --profile web remove dsh-rfq-compare`.

**Exemple de premier prompt :** *« Compare les devis RFQ multi-fournisseurs fournis avec `rfq_compare` en prix unitaire équivalent CNY et affiche la meilleure offre, l'écart et les délais. »*

## Capacités principales

- **Classement par article** : `rfq_compare` trie les devis par prix unitaire équivalent CNY (délai le plus court en cas d'égalité) et indique la meilleure offre, la deuxième, l'écart (centimes et points de base), les délais, le nombre de fournisseurs et `rank`.
- **Calcul en centimes entiers et taux FX surchargeables** : Tous les montants sont calculés en centimes entiers (`unit_price_cents` ou `unit_price` à 2 décimales). Les taux hors ligne par défaut (`CNY 1.00 / USD 7.20 / EUR 7.80`) sont surchargeables via `fx_rates`.
- **Trois drapeaux d'anomalie non destructifs** : Signale `below_cost`, `over_budget` et `expired` selon `cost_lines`, `budgets` et `as_of` (UTC du jour par défaut) tout en conservant tous les devis pour revue humaine.
- **Export CSV vérifiable** : `rfq_export` écrit une ligne par article au format RFC 4180 (avec neutralisation des formules Excel) dans `$DSH_HOME/dsh-rfq-compare/exports/` et renvoie le chemin, `sha256`, le nombre de lignes et la taille en octets.

## Fonctionnement

![Diagramme de flux dsh-rfq-compare](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

`rfq_ingest` valide et stocke les devis CSV/JSON en mémoire (en remplaçant les doublons `supplier + material` et en attribuant `Q001`…) ; `rfq_compare` convertit les montants en centimes CNY et produit le classement et la matrice d'anomalies ; `rfq_export` enregistre le tableau comparatif via `safeExportPath`.

![Sortie de démarrage rapide dsh-rfq-compare](docs/assets/quickstart.png)

## Commandes, outils et interface

Plugin d'outils côté hôte uniquement, sans commande slash, route web ni composant UI client. Il enregistre 3 outils :

| Outil | Niveau de risque | Description |
|---|---|---|
| `rfq_ingest` | R0 lecture seule | Charge des devis CSV ou JSON en mémoire, valide les champs et attribue `quote_id` |
| `rfq_compare` | R0 lecture seule | Compare les devis par article avec écarts, délais et drapeaux d'anomalie |
| `rfq_export` | R1 écriture locale | Exporte le CSV comparatif dans `$DSH_HOME/dsh-rfq-compare/exports/` avec `sha256` |

Voir [docs/configuration.md](docs/configuration.md) pour les arguments complets, en-têtes CSV et codes d'erreur.

## Configuration

Aucune clé Schemastery n'est requise. Passez `as_of`, `cost_lines`, `budgets`, `fx_rates` et `filename` à chaque appel d'outil, et utilisez `DSH_RFQ_COMPARE_HOME` pour redéfinir le dossier d'export en test. Voir [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **Hors ligne et zéro dépendance** : Aucune dépendance d'exécution, aucun appel FX en direct, aucun appel LLM ni téléversement. Les fichiers sources restent en lecture seule ; seule l'exportation `rfq_export` écrit dans `exports/`.
- **Périmètre commercial** : Compare uniquement les prix unitaires — exclut le fret, les droits, les taxes, les conditions de paiement, le MOQ, les tarifs dégressifs et les conversions d'unités.
- **Revue humaine requise** : Les taux intégrés sont des valeurs statiques par défaut ; fournissez explicitement `fx_rates`, `cost_lines` et `budgets` pour vos revues achats réelles.

## Compatibilité

| Critère | Exigence |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| Dépendances d'exécution | Aucune (zéro dépendance) |
| Plateforme | Tout environnement compatible DSH (ESM pur) |

## Extensions et usage avancé

- **Comparaisons historiques reproductibles** : Passez à la fois `fx_rates` (ex. `{ "USD": 7.25, "EUR": 7.85 }`) et `as_of` (ex. `"2026-11-02"`).
- **Chaîne achats** : Associez-le aux plugins de rapprochement à trois voies et d'ingestion de tableaux pour couvrir tout le cycle devis-facture.

## FAQ

**Un devis expirant le jour `as_of` est-il considéré comme expiré ?**
Non. La vérification utilise `valid_until < as_of`, donc les devis valides à la date `as_of` restent actifs.

**Les taux de change sont-ils récupérés en direct ?**
Non. Les taux intégrés (`CNY 1.00 / USD 7.20 / EUR 7.80`) sont des valeurs hors ligne déterministes ; fournissez `fx_rates` pour les taux actuels.

**Que se passe-t-il si je réimporte un devis pour le même fournisseur et article ?**
`rfq_ingest` remplace l'entrée précédente pour la paire `supplier + material` sans créer de doublon.

## Écosystème et interopérabilité

- Utilise l'espace de noms `rfq_*` et fonctionne avec `dsh-ap-three-way` et `dsh-table-ingest`.
- Consultez [docs/family.md](docs/family.md) pour le catalogue complet des plugins DSH de PerryLink.

## Développement et licence

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` exécute `lint`, `typecheck`, `test`, `check:readmes` et `gate`. Sous licence [Apache License 2.0](LICENSE) (voir aussi `NOTICE` et `THIRD-PARTY-NOTICES`). Plugin communautaire non affilié à DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
