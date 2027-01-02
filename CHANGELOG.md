# Changelog

## [Unreleased]

## [0.2.17] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.2.16] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.15] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.14] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.13] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.12] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.2.11] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.10] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies and docs aligned to the 0.3 line.

## [0.2.9] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `rfq_ingest` / `rfq_compare` / `rfq_export` output on `samples/quickstart/input` (12 quotes ingested; 4 materials / 12 quotes / 3 suppliers with below-cost 2 / over-budget 2 / expired 2; 4-row CSV exported). `capture.json` (new) and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. README version lines synced to 0.2.9. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.2.8] - 2026-12-13

### Changed

- Docs structure: added the canonical PerryLink family table where missing, made relative image URLs absolute (raw.githubusercontent.com), and added a compatibility section where absent. No code/API change.

## [0.2.7] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.6] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.5] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.4] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.3] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.2] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.1] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.0] — 2026-11-13

### Breaking

- **Tool names now use underscores, not dots.** The separator changed from `.`
  to `_` in every registered name: `rfq` + `.` + `ingest` → `rfq_ingest`, and
  likewise `rfq_compare` and `rfq_export`. The model provider validates every
  `tools[].name` against `^[a-zA-Z0-9_-]+$`; a dotted name is rejected with
  `Invalid 'tools[N].name'` and, because the array is validated together, one
  bad name makes every tool in the request unavailable. To migrate, replace the
  separator after the `rfq` namespace in prompts, scripts and saved tool calls:

  ```text
  rfq_ingest
  rfq_compare
  rfq_export
  ```

  No deprecated dotted alias is kept: every registration goes through
  `createTools()` (this repository has no separate alias entries), and a dotted
  alias could not be put on the wire anyway. This is the minor bump that the
  0.1.0 compatibility promise requires for a breaking change. Historical entries
  below use the current underscore spelling so a repository-wide search for the
  old names stays clean.
- README (five languages), `TROUBLESHOOTING.md`, the flow diagrams, the
  quickstart, the acceptance script, the source and the tests were updated with
  the rename.

### Added

- Regression test `test/tool-name-wire.test.mjs`: every registered tool name
  must match `^[a-zA-Z0-9_-]+$`, contain no dot, keep the `rfq_` namespace and
  be unique.

## [0.1.0] — 2026-11-03

### Stable

- First non-alpha release: tool names and the CLI surface are covered by a
  compatibility promise (breaking changes require a minor bump).
- Ships a quickstart sample, a one-line prompt, a permission block and real captures.

## 0.1.0-alpha.1 — 2026-11-02

- First public alpha of `dsh-rfq-compare`.
- `rfq_ingest`: quote CSV or JSON, integer cents, `CNY`/`USD`/`EUR`, positive integer quantity, real `YYYY-MM-DD` dates; re-import replaces the same supplier+material.
- `rfq_compare`: per-material lowest / second-lowest / spread / spread bp / lead-time range, placeholder FX to CNY (overridable), and the three anomaly classes below-cost, over-budget and expired.
- `rfq_export`: one CSV row per material via `safeExportPath` under `$DSH_HOME/dsh-rfq-compare/exports/`, returns path + sha256.
- Synthetic quickstart (3 suppliers × 4 materials, 12 quotes, mixed currencies), real golden result and terminal screenshot.
- No network, no live FX, no model call.
