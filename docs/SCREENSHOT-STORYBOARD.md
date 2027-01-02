# dsh-rfq-compare Screenshot Storyboard

- **Target surface**: DeepSeek Harness Web UI (`1440x900`, light theme, sanitized synthetic data from `samples/quickstart/input/quotes.csv`).
- **Existing assets**:
  - `docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png` — real tool result card in DSH Web UI.
  - `docs/assets/quickstart.png` — quickstart terminal output preview.
  - `docs/assets/dsh-rfq-compare-flow-v5-light.svg` — three-tool local RFQ comparison workflow diagram.
  - `docs/social-preview.png` — repository social preview card.

## Shot List

1. **Shot 1 — Multi-Supplier Bid Ranking**: Run the quickstart prompt on `samples/quickstart/input/quotes.csv`, capturing `rfq_ingest` and `rfq_compare` with lowest/second-lowest CNY integer-cent prices, spreads, and lead times.
2. **Shot 2 — Non-Destructive Anomaly Flags**: Highlight `below_cost`, `over_budget`, and `expired` flags preserved alongside rankings for human review.
3. **Shot 3 — SHA-256 Comparison CSV Export**: Show the `rfq_export` card confirming CSV creation under `$DSH_HOME/dsh-rfq-compare/exports/` with `sha256` checksum and zero outbound network calls.
