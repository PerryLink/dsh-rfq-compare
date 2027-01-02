# dsh-rfq-compare

[Apache-2.0](LICENSE) · DSH Plugin

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · ランタイム依存ゼロ、整数セント演算、ネットワーク呼び出しなし
<!-- /automd:compat -->

![dsh-rfq-compare ツール結果カード](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## 概要

`dsh-rfq-compare` は DeepSeek Harness 向けのローカルサプライヤー見積比較（RFQ）プラグインです。複数サプライヤーの CSV または JSON 見積を取り込み、CNY 整数セントへ換算したうえで資材ごとに最安値・次点価格・価格差・納期レンジを順位付けします。原価割れ・予算超過・期限切れの見積を自動除外せずにフラグ付けし、SHA-256 チェックサム付きの比較 CSV をエクスポートできます。

## クイックスタート

1. プラグインをインストールします：

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. 最小構成（`cordis.patch.yml`、プラグイン固有の設定キー不要）：

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. 同梱サンプルで動作確認します：

```sh
node samples/quickstart/run.mjs --check
```

アンインストールは `dsh plugin --profile web remove dsh-rfq-compare` を実行してください。

**初回チャット例：**「`rfq_compare` で同梱の複数サプライヤー RFQ 見積を CNY 換算単価で比較し、最安値・価格差・納期を表示してください。」

## 主な機能

- **資材別の見積順位付け**：`rfq_compare` は CNY 換算単価順（同額なら短納期優先）に並び替え、最安値・次点価格・価格差（セントおよび bps）・納期レンジ・サプライヤー数・`rank` を出力します。
- **整数セント演算と為替レート上書き**：全金額を整数セントで計算（`unit_price_cents` または小数 2 桁の `unit_price` を受理）し、内蔵のオフライン仮レート（`CNY 1.00 / USD 7.20 / EUR 7.80`）は `fx_rates` で上書き可能です。
- **3 種類の非破壊異常フラグ**：ユーザー指定の `cost_lines`、`budgets`、`as_of`（既定は当日 UTC）に対して `below_cost`、`over_budget`、`expired` をフラグ付けしつつ、人手レビュー用に全見積を順位表に残します。
- **検証可能な CSV エクスポート**：`rfq_export` は RFC 4180 CSV（Excel 数式無害化対応）で 1 資材 1 行を `$DSH_HOME/dsh-rfq-compare/exports/` に出力し、パス・`sha256`・行数・バイト数を返します。

## 動作の仕組み

![dsh-rfq-compare ワークフロー図](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

`rfq_ingest` が CSV または JSON 見積を検証してプロセスメモリに格納し（重複する `supplier + material` は置換し `Q001`… を付与）、`rfq_compare` が CNY セント換算と順位・異常マトリクスを生成し、`rfq_export` が `safeExportPath` 経由で比較 CSV を保存します。

![dsh-rfq-compare クイックスタート出力](docs/assets/quickstart.png)

## コマンド・ツール・UI

ホスト側専用ツールプラグインであり、スラッシュコマンド・Web ルート・UI スロットはありません。以下の 3 ツールを登録します：

| ツール | リスクレベル | 説明 |
|---|---|---|
| `rfq_ingest` | R0 読み取り専用 | CSV/JSON 見積をメモリに取り込み、項目検証と `quote_id` 付与を行う |
| `rfq_compare` | R0 読み取り専用 | 資材ごとに価格差・納期・異常フラグ付きで見積を比較する |
| `rfq_export` | R1 ローカル書き込み | 資材別比較 CSV を `$DSH_HOME/dsh-rfq-compare/exports/` に出力し `sha256` を返す |

引数・CSV ヘッダー・エラーコードの詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

Schemastery 設定キーは不要です。`as_of`、`cost_lines`、`budgets`、`fx_rates`、`filename` はツール呼び出しごとに渡します。テスト時は `DSH_RFQ_COMPARE_HOME` で出力先ルートを上書きできます。詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・既知の制限

- **オフライン＆依存ゼロ**：ランタイム依存ゼロ、リアルタイム為替取得なし、LLM 呼び出しなし、アップロードなし。元ファイルは読み取り専用で、メモリ上の見積はプロセス終了時に消去されます。書き込みは `rfq_export` の `exports/` のみです。
- **比較対象の範囲**：単価のみを比較します。運賃・関税・税金・支払条件・MOQ・段階価格・単位換算は対象外です。
- **人手レビュー必須**：内蔵レートは静的な仮値です。実務レビューでは `fx_rates`、`cost_lines`、`budgets` を明示指定してください。

## 互換性

| 項目 | 要件 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| ランタイム依存 | なし（ゼロ依存） |
| プラットフォーム | DSH が動作する全環境（純粋 ESM） |

## 拡張と応用

- **再現可能な履歴比較**：`fx_rates`（例：`{ "USD": 7.25, "EUR": 7.85 }`）と `as_of`（例：`"2026-11-02"`）を両方指定して再実行できます。
- **調達パイプライン連携**：買掛三点照合や表取り込みプラグインと組み合わせ、見積比較から請求書照合まで一貫処理できます。

## FAQ

**`as_of` 当日が有効期限の見積は期限切れになりますか？**
いいえ。`valid_until < as_of` で判定するため、当日期限の見積は有効として扱われます。

**為替レートは自動取得されますか？**
いいえ。内蔵値（`CNY 1.00 / USD 7.20 / EUR 7.80`）はオフライン用の仮値です。最新レートは `fx_rates` で指定してください。

**同じサプライヤー・資材の見積を再取り込みするとどうなりますか？**
`rfq_ingest` は重複行を作らず、既存の `supplier + material` エントリを上書きします。

## エコシステムと相互運用

- `rfq_*` ツール名前空間を使用し、`dsh-ap-three-way` および `dsh-table-ingest` と連携できます。
- PerryLink DSH プラグイン全体のカタログは [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` は `lint`、`typecheck`、`test`、`check:readmes`、`gate` を実行します。[Apache License 2.0](LICENSE) の下で提供されます（`NOTICE`・`THIRD-PARTY-NOTICES` も参照）。コミュニティプラグインであり、DeepSeek とは公式関係はありません。

<!-- automd:footer -->
<!-- /automd:footer -->
