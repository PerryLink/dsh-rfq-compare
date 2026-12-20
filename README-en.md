<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png" width="100%" alt="dsh-rfq-compare real tool-result card: the rfq_compare call expanded in the DeepSeek Harness Web UI, showing its input arguments and the tool's real RFQ comparison result (4 materials / 12 quotes / 3 suppliers; below-cost 2, over-budget 2, expired 2; the same turn also ingests 12 quotes and exports a 4-row CSV)">

<sub>Real screenshot (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): the Web UI rendering of the <code>rfq_compare</code> tool result — the same turn runs three real calls in order: ingest (12 quotes stored), compare (input as_of 2026-11-02, 4 cost lines and 4 budgets; output 4 materials / 12 quotes / 3 suppliers, below-cost 2, over-budget 2, expired 2) and export (a 4-row CSV); the expanded card shows the compare input and output. The session is a fixture built from the real tool outputs and loaded by the host, not a mockup.</sub>

# dsh-rfq-compare

**Put several suppliers' quotes for the same materials into one table: who is cheapest, by how much, how fast, and which quote is below cost, over budget, or already expired.**

An RFQ comparison plugin for DeepSeek Harness: amounts stay in integer cents, FX rates are a documented placeholder, anomalies are flags rather than automatic disqualification, and the result is a CSV a buyer can review — no network, no model call, no upload.

Last verified on DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Install](#three-step-setup) · [Configuration](#configuration) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibility)
[![npm](https://img.shields.io/npm/v/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-rfq-compare/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibility)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-rfq-compare?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-rfq-compare?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare?ref=badge)

```sh
dsh plugin --profile <profile> add dsh-rfq-compare
```

</div>

<sub>Community plugin, not affiliated with DeepSeek. Canonical repository: <https://github.com/PerryLink/dsh-rfq-compare>.</sub>

## What it is

One material, three suppliers, three prices — possibly in CNY, USD and EUR, with different lead times, and some quote that has already expired. `dsh-rfq-compare` reads that quote table, normalizes every amount to integer cents and then to CNY through a placeholder FX rate, ranks each material by lowest and second-lowest unit price with the spread and lead-time range, and tags every quote with three anomaly classes: **below cost line / over budget / expired**. When you need a record, it writes the comparison to a CSV with a sha256. Everything happens in in-process memory and a local directory: no network, no model call.

> **Status: alpha / public-synthetic / partial / not counted / not GA.** No customer data, customer evidence, or production-readiness claim.

### Fits / does not fit

- **Fits:** post-RFQ comparison when one material has 2–10 supplier quotes; answering "who is cheapest, by how much, how fast, and is anything below cost or over budget"; handing a buyer a CSV to review.
- **Does not fit:** tender scoring, supplier qualification, contract review; landed cost with live FX, freight, duty or tax; writing back to an ERP or placing orders; letting a model invent a price.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-light.svg" width="100%" alt="dsh-rfq-compare comparison chain: CSV and JSON quote channels meet rfq_ingest, normalise to integer cents, rank into a material by supplier score matrix, carry three advisory anomaly flags, and write a local CSV with sha256 through rfq_export">
</picture>

<sub>Dual quote channels → integer cents → material score matrix → local CSV artifact; anomalies are flags, never auto-rejections, and input files stay read-only.</sub>

## Three-step setup

1. **Install** (pick one channel):

   ```sh
   # npm channel (recommended, published releases)
   dsh plugin --profile <profile> add dsh-rfq-compare
   # git channel (latest main)
   dsh plugin --profile <profile> add github:PerryLink/dsh-rfq-compare
   # tarball channel: pnpm pack in this repo, then
   dsh plugin --profile <profile> add ./dsh-rfq-compare-<version>.tgz
   ```

2. **Minimal config**: there are no profile config keys; `cordis.patch.yml` just inserts one row:

   ```yaml
   - insert:
       - id: dsh-rfq-compare
         name: 'dsh-rfq-compare'
   ```

3. **Verify it mounts**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-rfq-compare
   ```

   Then run the bundled sample to confirm the compare and export path:

   ```sh
   node samples/quickstart/run.mjs --check
   ```

**Uninstall**: `dsh plugin --profile <profile> remove dsh-rfq-compare` (or remove the row from the profile patch).

## Core capabilities

- **Per-material comparison** — every supplier quote for one material in one table: lowest, second-lowest, spread (cents and basis points), lead-time range, supplier count, and a 1-based `rank` per quote.
- **Integer cents** — internally every amount is integer cents (`1234` = 12.34), so floating point never enters the comparison; a major-unit upstream can send `unit_price: 12.34` and it converts exactly.
- **Placeholder FX, overridable** — `CNY 1.00 / USD 7.20 / EUR 7.80` is a fixed placeholder that makes cross-currency comparison reproducible; pass the day's rates through `fx_rates`. There is no live feed.
- **Three anomaly classes as flags** — below cost line, over budget, and expired are **flags**, not automatic disqualification: flagged quotes still participate in ranking and a human decides.
- **Reviewable CSV export** — `rfq_export` writes one row per material to `$DSH_HOME/dsh-rfq-compare/exports/` and returns the path, `sha256`, row and byte counts; the source quote file stays read-only.
- **Stable quote ids and error codes** — import assigns stable `Q001`… ids; every failure is a stable `E_RFQ_*` code, never a silent swallow.
- **R0 / R1 risk labels** — `rfq_ingest` and `rfq_compare` are R0 (read-only files plus in-process state); only `rfq_export` is R1 (local write).

## Input

- **Quote CSV**: at least `supplier,material,qty,currency,lead_time_days,valid_until`; the price column is `unit_price_cents` (integer cents, preferred) or `unit_price` (major units, at most two decimals); `note` is optional.
- **Or a JSON quote array** with the same fields, convenient when another system emits them.
- **Optional assumptions**: `cost_lines` (CNY cents per unit), `budgets` (CNY cents for the quoted quantity), `fx_rates` (override the placeholder), `as_of` (expiry date, default today UTC).
- Quantity must be an integer **> 0**; unit price must be integer cents **> 0**; dates are `YYYY-MM-DD`.
- Re-importing the same `supplier + material` replaces that quote; different suppliers for one material are all kept.

## Output

- `rfq_ingest`: `{ added, updated, total, quotes[] }`, each quote with a stable `quote_id` (`Q001`…).
- `rfq_compare`: per-material result with
  - `lowest` / `second_lowest` (normalized to CNY; ties by shorter lead time),
  - `price_spread_cents` / `price_spread_bp`,
  - `lead_time_days: { min, max }`, `supplier_count`, per-quote `rank`,
  - `anomalies.below_cost[]` / `anomalies.over_budget` / `anomalies.expired[]`.
- `rfq_export`: one CSV row per material written to `$DSH_HOME/dsh-rfq-compare/exports/`, returning path, `sha256`, row and byte counts. The source quote file is read-only.

## Comparison rules

1. **Normalize to CNY before ranking**: `unit_price_cents × rate_bp ÷ 10000`, rounded to integer cents. Placeholder rates: `CNY 1.00 / USD 7.20 / EUR 7.80`; override with `fx_rates: { "USD": 7.25 }`.
2. **Lowest** is the lowest normalized unit price; ties go to the shorter lead time, then supplier name. **Second-lowest** is the next row.
3. **Spread** = second − lowest (cents); **spread bp** = spread ÷ lowest × 10000.
4. **Below cost**: a quote's normalized unit price is below that material's `cost_lines` value; the gap is reported per quote.
5. **Over budget**: the cheapest offer's total (quantity × normalized unit price) exceeds that material's `budgets` value; budget, total and gap are reported.
6. **Expired**: `valid_until < as_of`; a quote valid on `as_of` is not expired.
7. Anomalies are **flags**, not automatic disqualification: flagged quotes still participate in ranking; a human decides.

## Tools

Tool names are stable API; the descriptions stay English to match runtime output.

| Tool | Purpose | Risk |
|---|---|---|
| `rfq_ingest` | Import quotes from CSV or JSON; replace supplier+material; validate currency/qty/price/date | R0 |
| `rfq_compare` | Per-material lowest, second, spread, lead time, placeholder FX and the three anomaly classes | R0 |
| `rfq_export` | Write the comparison CSV via `safeExportPath`; return path + sha256 | R1 local write |

### Quote CSV header

```csv
supplier,material,qty,unit_price_cents,currency,lead_time_days,valid_until,note
DEMO-SUP-A,MAT-1001,100,125000,CNY,14,2026-12-31,"annual frame price, CNY"
DEMO-SUP-B,MAT-1001,100,17200,USD,21,2026-12-15,"USD quote, locked Q4"
```

Use either `unit_price_cents` (integer cents) or `unit_price` (major units, at most two decimals); both become integer cents internally.

### Tool call surface

```sh
# 1) ingest
#    tool: rfq_ingest({ csv_text: "..." })
#    or:   rfq_ingest({ quotes: [{ supplier, material, qty, unit_price_cents, currency, lead_time_days, valid_until }] })

# 2) compare with cost lines, budgets and a fixed as_of
#    tool: rfq_compare({ as_of: "2026-11-02", cost_lines: [...], budgets: [...] })

# 3) export
#    tool: rfq_export({ as_of: "2026-11-02", cost_lines: [...], budgets: [...], filename: "rfq-compare.csv" })
```

## Example

Paste this one line into the agent:

> Compare these three suppliers' quotes per material, flag the ones below the cost line, over budget or already expired, and export a comparison table.

Reproduce the bundled sample and compare with the golden file:

```sh
node samples/quickstart/run.mjs --check
```

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/quickstart.png" width="100%" alt="illustrative terminal-output render of the dsh-rfq-compare quickstart command: 12 quotes, 4 materials, all three anomaly classes and the exported CSV row count">

![illustrative terminal-output render of the dsh-rfq-compare quickstart command: 12 quotes, 4 materials, all three anomaly classes and the exported CSV row count](https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-demo.gif)

*Illustrative mockup — frames rendered from the real command output; not a screenshot.*

*The animated version of the same run.*

The sample is synthetic: 3 suppliers × 4 materials = 12 quotes (`DEMO-SUP-*` / `MAT-100*`), deliberately mixed CNY/USD/EUR, with one below-cost line, two over-budget materials and two expired quotes so all three anomaly classes are exercised. `samples/quickstart/expected/result.json` is the real stdout of `node samples/quickstart/run.mjs --json`, not hand-written; the screenshot is the real output of the command above.

## Acceptance evidence

Public/synthetic fixtures live in `samples/quickstart/`; `ACCEPTANCE.csv` records 16 checks, all `counted=false` except the quickstart row.

| req_id | metric | threshold | actual | pass | source | counted |
|---|---|---|---|---|---|---|
| RFQ-A02 | compare 4 materials | 4/12/3 | 4/12/3 | true | public/synthetic | false |
| RFQ-A03 | lowest/second/spread | Q002/Q001/1160 | Q002/Q001/1160 | true | public/synthetic | false |
| RFQ-A14 | CSV export | 4 rows + sha256 | 4 rows/14862e9b3dac | true | public/synthetic | false |
| PS1-QS01 | quickstart golden | 1/1 | 1 | true | synthetic/quickstart | true |

*Fixture-backed acceptance rows, not a customer run; no output was invented.*

## Configuration

This plugin has **no profile config keys**: `cordis.patch.yml` only inserts one row and defines no `config` block. Everything tunable is a per-call argument, plus one environment variable used by tests.

| Argument / variable | Default | Meaning |
|---|---|---|
| `as_of` | Today (UTC) | Reference date for expiry; a quote is expired only when `valid_until < as_of`, a quote valid on that date is not |
| `cost_lines` | Caller-provided | Material cost line in CNY cents per unit; it must come from the caller and is never inferred |
| `budgets` | Caller-provided | Material budget in CNY cents for the quoted quantity, used by the over-budget flag |
| `fx_rates` | `CNY 1.00 / USD 7.20 / EUR 7.80` | Override the placeholder rates, e.g. `{ "USD": 7.25 }` (CNY per one foreign unit) |
| `filename` | — | Export file name for `rfq_export`, `[A-Za-z0-9._-]` only; the directory is fixed at `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_HOME` | Injected by the host | Write root: `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_RFQ_COMPARE_HOME` | Unset | Override the local write root (tests); by default it is exactly `$DSH_HOME/dsh-rfq-compare` |

<details>
<summary>Full per-tool argument table</summary>

| Tool | Argument | Required | Notes |
|---|---|---|---|
| `rfq_ingest` | `csv_text` | one of two | Whole CSV text; header in "Quote CSV header" |
| `rfq_ingest` | `quotes[]` | one of two | JSON quote array with the same fields as the CSV columns |
| `rfq_compare` | `as_of` | no | `YYYY-MM-DD`, defaults to today (UTC) |
| `rfq_compare` | `cost_lines[]` | no | Cost-line assumptions, CNY cents per unit |
| `rfq_compare` | `budgets[]` | no | Budget assumptions, CNY cents for the quoted quantity |
| `rfq_compare` | `fx_rates` | no | FX overrides; an unknown currency key raises `E_RFQ_CURRENCY` |
| `rfq_export` | all of the above + `filename` | no | `[A-Za-z0-9._-]` only; path escapes raise `E_RFQ_PATH_INVALID` / `E_RFQ_PATH_NOT_ALLOWED` |

</details>

## FAQ

<details>
<summary>Why integer cents?</summary>

Floating point makes `0.1 + 0.2 !== 0.3`; a price comparison has to be exact to the cent. `unit_price_cents: 1234` means 12.34. If the upstream only has major units, send `unit_price: 12.34` and it is converted exactly.

</details>

<details>
<summary>Are the FX rates live?</summary>

No. `CNY 1.00 / USD 7.20 / EUR 7.80` is a fixed placeholder so a cross-currency comparison is reproducible. For real work, pass the day's rates through `fx_rates` and record their source; this package never calls an FX API.

</details>

<details>
<summary>Are quotes persisted?</summary>

`rfq_ingest` only updates an in-process table; it disappears when the process ends. Only `rfq_export` writes the comparison CSV to `$DSH_HOME/dsh-rfq-compare/exports/`. The original quote file is read-only; keep your own copy if you need the raw quotes later.

</details>

<details>
<summary>How are multiple suppliers for one material ordered?</summary>

By normalized CNY unit price ascending; ties by shorter lead time, then supplier name. Lowest and second-lowest are the first two rows; each quote carries a 1-based `rank`.

</details>

<details>
<summary>Is a quote expiring today already expired?</summary>

No. The check is `valid_until < as_of`; `valid_until == as_of` is still valid. `as_of` defaults to today (UTC).

</details>

<details>
<summary>Does it modify my files or upload data?</summary>

No. It reads only the quote/assumption files you point it at; it writes only to `$DSH_HOME/dsh-rfq-compare/exports/`; no network, no model call, no upload.

</details>

## Permissions & security boundaries

- Read: the quote CSV/JSON you point it at, plus optional cost-line and budget assumptions (sample: `samples/quickstart/input/quotes.csv`, `samples/quickstart/input/assumptions.json`); nothing else.
- Write: only `rfq_export` writes `$DSH_HOME/dsh-rfq-compare/exports/`; `rfq_ingest` only updates an in-process table.
- Network: no.
- External systems: none. No FX API, no model call, no upload.

`rfq_ingest` and `rfq_compare` are **R0** (read-only files + in-process state); `rfq_export` is **R1** (local write under `$DSH_HOME/dsh-rfq-compare/exports/`). `DSH_RFQ_COMPARE_HOME` overrides the write root for tests.

- **Read-only input**: the original quote file is never rewritten; save your own copy if you need to archive it.
- **Single write surface**: the only write target is `exports/`, and file names are checked by `safeExportPath` so path escapes are rejected.
- **No network, no model call, no upload**: no FX API is called and no model is asked to invent a price.
- **Nothing fails silently**: every failure path carries a stable `E_RFQ_*` code plus a plain-language next step.

## Known limitations

- Quote-level comparison only: no supplier qualification, scoring, award recommendation, contract or tender compliance.
- Placeholder FX only; no freight, duty, tax, payment terms, MOQ or tiered pricing. Cross-currency conclusions are a first pass.
- No unit conversion (pieces/cases/kg); all quotes for one material must use the same unit of measure.
- Cost lines and budgets must come from the caller; nothing is inferred or guessed.
- Quotes live in memory only; re-run `rfq_ingest` after a restart.
- Exported CSV uses RFC 4180 quoting and neutralises Excel formula prefixes with a leading `'` (plain numbers stay numeric).
- Local files only; no network, no model call, no upload.
- Public/synthetic samples only; alpha/partial, not counted, not GA.

## Compatibility

| Surface | Status |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| Platforms | All; local files only |
| Data | No network, no model call, no upload |
| Runtime deps | None; uses the host-provided `@deepseek-ai/dsh-tools` / `@deepseek-ai/cordis` |

## Troubleshooting

Stable codes include `E_RFQ_EMPTY`, `E_RFQ_QTY`, `E_RFQ_CURRENCY`, `E_RFQ_PRICE`, `E_RFQ_DATE`, `E_RFQ_CSV`, `E_RFQ_PATH_INVALID`. See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for the symptom/cause/action table.

## Ecosystem & quality

- [dshfind plugin page](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare) (installs and ranking)
- [npm package page](https://www.npmjs.com/package/dsh-rfq-compare) (published versions and downloads)
- [CI workflow](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml) (build / lint / typecheck / test / gate on every push)
- [Domain index](https://perrylink.github.io/dsh-plugins/) (PerryLink procurement and supply-chain plugins)
- [Ecosystem knowledge base](https://perrylink.github.io/dsh-plugin-guide/) — measured data, not marketing: plugin development guide · plugin-selection data · maintenance criteria

## Development

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck
node --test test/*.test.mjs
node scripts/gate.mjs
```

Current version `0.2.12` · 37 tests (`node --test test/*.test.mjs`). The release gate is `pnpm gate`: metadata and README checks first (`scripts/lint.mjs`), then acceptance (`scripts/acceptance.mjs`), then every `ACCEPTANCE.csv` row must have `pass=true`.

The README hero is now a **real tool-result-card screenshot**, `docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png`: the tool's genuine output on the shipped `samples/quickstart` sample was turned by `make-session.mjs` into a host-validated v4 session fixture, rendered by the DSH v0.3.0-rc.1 Web UI in an isolated `DSH_HOME`, and captured with Playwright (2026-12-13; capture pipeline: [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)). The generated older hero, flow and demo images stay in `docs/assets/` for external links.

The README images are generated programmatically by [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Pillow hero + hand-written SVG): it writes `dsh-rfq-compare-hero-{zh,en}-{light,dark}.webp` and `dsh-rfq-compare-flow-v5-{light,dark}.svg`, and is safe to re-run; this repo has no benchmark data, so no measured-data bar chart is produced.

Topics: `deepseek-harness`, `dsh`, `dsh-plugin`, `rfq`, `quote`, `procurement`, `compare`, `csv`, `perrylink`

## Related projects

- [dsh-pim-lint](https://github.com/PerryLink/dsh-pim-lint) — material master-data checks
- [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) — invoice/PO/GRN three-way match
- Procurement pack (`dsh-procurement-pack`, sibling repository) — RFQ compare → PIM lint → three-way match
- [Domain index](https://perrylink.github.io/dsh-plugins/)

## Family & thanks

This project is part of the DeepSeek Harness plugin family from [PerryLink](https://github.com/PerryLink) (all Apache-2.0). If it is useful, **a star helps the next person find it** — nothing is gated behind it.

- [@PerryLink](https://github.com/PerryLink) — creator and maintainer: the comparison core, integer-cent amounts and placeholder FX, the three anomaly rules, the acceptance sample and the five-language docs.

<details>
<summary>Expand all plugins</summary>

| Plugin | Status |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 FROZEN — see the repo README |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRED — see the repo README |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 FROZEN — see the repo README |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 FROZEN — see the repo README |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 FROZEN — see the repo README |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 FROZEN — see the repo README |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 FROZEN — see the repo README |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 FROZEN — see the repo README |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 FROZEN — see the repo README |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 FROZEN — see the repo README |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 FROZEN — see the repo README |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 FROZEN — see the repo README |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRED — see the repo README |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRED — see the repo README |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## License

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-rfq-compare contributors

See also `NOTICE` and `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Community plugin, not affiliated with DeepSeek.</sub></p>
