# dsh-rfq-compare Marketplace Overview

Local supplier RFQ comparison plugin for DeepSeek Harness. It ingests multi-vendor CSV or JSON quotes, converts amounts into CNY integer cents, ranks lowest and second-lowest bids with price spreads and lead-time ranges per material, flags below-cost, over-budget, and expired quotes without auto-excluding them, and exports a SHA-256 verified comparison CSV.

## Highlights

- **Per-material bid ranking**: `rfq_compare` sorts quotes by CNY-equivalent unit price (shortest lead time breaks ties) and reports lowest, second-lowest, spread (cents and bps), lead-time bounds, supplier count, and `rank`.
- **Integer-cent math & overridable FX**: Computes all prices in integer cents with placeholder offline rates (`CNY 1.00 / USD 7.20 / EUR 7.80`) overridable via `fx_rates`.
- **Three non-destructive anomaly flags**: Flags `below_cost`, `over_budget`, and `expired` quotes against `cost_lines`, `budgets`, and `as_of` while keeping all bids visible for human review.
- **Verifiable CSV export**: `rfq_export` writes one row per material in RFC 4180 CSV (with formula neutralization) to `$DSH_HOME/dsh-rfq-compare/exports/` and returns path, `sha256`, row count, and bytes.

## Tools

| Tool | Risk Level | Description |
|---|---|---|
| `rfq_ingest` | R0 read-only | Ingests CSV or JSON quotes into memory, validates fields, and assigns `quote_id` |
| `rfq_compare` | R0 read-only | Compares quotes per material with spreads, lead times, and anomaly flags |
| `rfq_export` | R1 local write | Exports per-material comparison CSV to `$DSH_HOME/dsh-rfq-compare/exports/` with `sha256` |

## Quick Start

```sh
dsh plugin --profile web add dsh-rfq-compare
```

Sample prompt (using `samples/quickstart/input/quotes.csv`):

> Compare the bundled multi-supplier RFQ quotes with `rfq_compare` in CNY-equivalent unit price and show the lowest bid, spread, and lead times.

## Security & Scope

- Zero runtime dependencies, no live FX fetches, no LLM calls, and no uploads; source files stay read-only, in-memory quotes clear on exit, and only `rfq_export` writes to `exports/`.
- Compares quote prices only—excludes freight, duties, taxes, payment terms, MOQ, tiered pricing, and unit conversions. Supply explicit live `fx_rates`, `cost_lines`, and `budgets` for real procurement reviews.
