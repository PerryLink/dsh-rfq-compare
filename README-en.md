# dsh-rfq-compare

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Zero runtime dependencies, integer-cent math, no network calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **2,888** (2026-11-02 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-rfq-compare); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

![dsh-rfq-compare tool result card screenshot](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## Overview

`dsh-rfq-compare` is a local supplier RFQ comparison plugin for DeepSeek Harness. It ingests multi-vendor CSV or JSON quotes, converts prices into CNY integer cents, ranks lowest and second-lowest bids with price spreads and lead-time ranges per material, flags below-cost, over-budget, and expired quotes without auto-excluding them, and exports a comparison CSV with a SHA-256 checksum.

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. Minimal configuration (`cordis.patch.yml`, no plugin-level keys required):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. Verify with the bundled sample:

```sh
node samples/quickstart/run.mjs --check
```

Uninstall with `dsh plugin --profile web remove dsh-rfq-compare`.

**First-run chat prompt:** *"Compare the bundled multi-supplier RFQ quotes with `rfq_compare` in CNY-equivalent unit price and show the lowest bid, spread, and lead times."*

## Core Capabilities

- **Per-Material Bid Ranking**: `rfq_compare` sorts quotes by CNY-equivalent unit price (shortest lead time breaks ties) and reports lowest, second-lowest, spread (cents and basis points), lead-time bounds, supplier count, and `rank`.
- **Integer-Cent Math & Overridable FX**: Computes all prices in integer cents (accepting `unit_price_cents` or 2-decimal `unit_price`); ships placeholder rates (`CNY 1.00 / USD 7.20 / EUR 7.80`) overridable via `fx_rates`.
- **Three Non-Destructive Anomaly Flags**: Flags `below_cost`, `over_budget`, and `expired` quotes against user-provided `cost_lines`, `budgets`, and `as_of` (default today UTC) while keeping all quotes ranked for human review.
- **Verifiable CSV Export**: `rfq_export` writes one row per material in RFC 4180 CSV (with Excel formula neutralization) to `$DSH_HOME/dsh-rfq-compare/exports/` and returns path, `sha256`, row count, and bytes.

## How It Works

![dsh-rfq-compare workflow diagram](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

CSV or JSON quotes are validated and stored in process memory by `rfq_ingest` (replacing duplicate `supplier + material` pairs and assigning `Q001`…); `rfq_compare` converts amounts to CNY cents and builds the per-material ranking and anomaly matrix; `rfq_export` persists the comparison table via `safeExportPath`.

![dsh-rfq-compare quickstart terminal output](docs/assets/quickstart.png)

## Commands, Tools & UI

This is a host-only tool plugin with no slash commands, web routes, or client UI slots. It registers 3 tools:

| Tool | Risk Level | Description |
|---|---|---|
| `rfq_ingest` | R0 read-only | Ingests CSV or JSON quotes into memory, validates fields, and assigns `quote_id` |
| `rfq_compare` | R0 read-only | Compares quotes per material with spreads, lead times, and anomaly flags |
| `rfq_export` | R1 local write | Exports per-material comparison CSV to `$DSH_HOME/dsh-rfq-compare/exports/` with `sha256` |

See [docs/configuration.md](docs/configuration.md) for full tool arguments, CSV headers, and error codes.

## Configuration

No Schemastery configuration keys are required. Pass `as_of`, `cost_lines`, `budgets`, `fx_rates`, and `filename` per tool call, and use `DSH_RFQ_COMPARE_HOME` to override the export root in tests. See [docs/configuration.md](docs/configuration.md) for details.

## Security Boundaries, Permissions & Known Limitations

- **Offline & Zero Dependencies**: Zero runtime dependencies, no live FX fetches, no LLM calls, and no uploads. Source quote files remain read-only; in-memory quotes clear on exit; only `rfq_export` writes to `exports/`.
- **Commercial Scope**: Compares quote prices only—excludes freight, duties, taxes, payment terms, MOQ, tiered pricing, and unit-of-measure conversions.
- **Human Review Required**: Built-in FX rates are static placeholders; supply live `fx_rates`, `cost_lines`, and `budgets` explicitly for real procurement reviews.

## Compatibility

| Dimension | Requirement |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| Runtime Dependencies | None (zero runtime dependencies) |
| Platform | Any environment running DSH (pure ESM) |

## Extensions & Advanced Usage

- **Reproducible Historical Comparisons**: Pass both `fx_rates` (e.g., `{ "USD": 7.25, "EUR": 7.85 }`) and `as_of` (e.g., `"2026-11-02"`) to `rfq_compare` and `rfq_export`.
- **Procurement Pipeline**: Pair with AP three-way matching and spreadsheet ingest plugins to cover quote comparison through invoice reconciliation.

## FAQ

**Is a quote expiring on `as_of` considered expired?**  
No. Expiration checks `valid_until < as_of`, so quotes valid on `as_of` remain active.

**Are exchange rates fetched live?**  
No. Built-in rates (`CNY 1.00 / USD 7.20 / EUR 7.80`) are deterministic offline placeholders; pass `fx_rates` for current rates.

**What happens if I ingest another quote for the same supplier and material?**  
`rfq_ingest` replaces the previous entry for that `supplier + material` pair rather than creating duplicates.

## Ecosystem & Interoperability

- Uses the `rfq_*` tool namespace and pairs with [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) and [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest).
- See [docs/family.md](docs/family.md) for the full 99-plugin PerryLink DSH catalog.

## Development & License

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` runs `lint`, `typecheck`, `test`, and `gate`. Licensed under [Apache License 2.0](LICENSE) (see also `NOTICE` and `THIRD-PARTY-NOTICES`). Community plugin, not affiliated with DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
