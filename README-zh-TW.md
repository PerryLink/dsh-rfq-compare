# dsh-rfq-compare

[Apache-2.0](LICENSE) · DSH Plugin

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 零執行期相依、整數分運算、無網路請求
<!-- /automd:compat -->

![dsh-rfq-compare 工具結果卡片](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## 簡介

`dsh-rfq-compare` 是面向 DeepSeek Harness 的本地供應商詢價單（RFQ）比價外掛。它匯入多供應商的 CSV 或 JSON 報價，換算為人民幣整數分，按物料排序最低價與次低價並計算價差與交期區間，對低於成本、超過預算及已過期報價進行非破壞性標記，並匯出附帶 SHA-256 校驗碼的比價 CSV。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. 最小設定（`cordis.patch.yml`，無需額外外掛級設定鍵）：

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. 使用內建範例驗證：

```sh
node samples/quickstart/run.mjs --check
```

移除指令：`dsh plugin --profile web remove dsh-rfq-compare`。

**首次對話範例：**「用 `rfq_compare` 按人民幣等值單價比對內建多供應商 RFQ 報價，列出最低價、價差與交期。」

## 核心能力

- **按物料報價排序**：`rfq_compare` 按人民幣等值單價排序（交期較短者優先），輸出最低價、次低價、價差（分與基點）、交期區間、供應商數量與 `rank`。
- **整數分運算與可覆寫匯率**：全部金額以整數分計算（支援 `unit_price_cents` 或兩位小數 `unit_price`）；內建離線占位匯率（`CNY 1.00 / USD 7.20 / EUR 7.80`），可透過 `fx_rates` 覆寫。
- **三類非破壞性異常標記**：依使用者提供的 `cost_lines`、`budgets` 與 `as_of`（預設當日 UTC）標記 `below_cost`、`over_budget` 與 `expired`，保留全部報價供人工覆核。
- **可驗證 CSV 匯出**：`rfq_export` 以 RFC 4180 CSV 格式（含 Excel 公式中和）將每項物料輸出為一列至 `$DSH_HOME/dsh-rfq-compare/exports/`，並回傳路徑、`sha256`、列數與位元組數。

## 工作原理

![dsh-rfq-compare 工作流程圖](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

`rfq_ingest` 驗證 CSV 或 JSON 報價並存入行程記憶體（重複的 `supplier + material` 會覆蓋舊資料並指派 `Q001`…）；`rfq_compare` 將金額換算為人民幣整數分並建立物料排序與異常矩陣；`rfq_export` 透過 `safeExportPath` 寫入比價結果表。

![dsh-rfq-compare 快速上手終端輸出](docs/assets/quickstart.png)

## 命令、工具與介面

本外掛僅在主機端提供工具，無斜線命令、網頁路由或用戶端 UI 插槽，共註冊 3 個工具：

| 工具 | 風險等級 | 說明 |
|---|---|---|
| `rfq_ingest` | R0 唯讀 | 將 CSV 或 JSON 報價匯入記憶體、驗證欄位並指派 `quote_id` |
| `rfq_compare` | R0 唯讀 | 按物料比對報價，輸出價差、交期與異常標記 |
| `rfq_export` | R1 本地寫入 | 將按物料彙總的比價 CSV 匯出至 `$DSH_HOME/dsh-rfq-compare/exports/` 並回傳 `sha256` |

完整參數、CSV 標頭與錯誤碼請參閱 [docs/configuration.md](docs/configuration.md)。

## 設定

無需 Schemastery 設定鍵。每次呼叫工具時按需傳入 `as_of`、`cost_lines`、`budgets`、`fx_rates` 與 `filename`；測試環境可透過 `DSH_RFQ_COMPARE_HOME` 覆寫匯出根目錄。詳見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **離線與零相依**：無執行期相依、不即時抓取匯率、不呼叫 LLM、不上传資料。原始報價檔保持唯讀；記憶體報價在行程結束後清除；僅 `rfq_export` 會寫入 `exports/`。
- **商務比價範圍**：僅比對報價單價，不含運費、關稅、稅費、付款條件、MOQ、階梯價與計量單位換算。
- **需人工覆核**：內建匯率為靜態占位值，正式採購覆核時請明確傳入即時 `fx_rates`、`cost_lines` 與 `budgets`。

## 相容性

| 維度 | 需求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| 執行期相依 | 無（零執行期相依） |
| 平台 | 任何支援 DSH 的環境（純 ESM） |

## 擴充與進階用法

- **可重現歷史比價**：同時傳入 `fx_rates`（例如 `{ "USD": 7.25, "EUR": 7.85 }`）與 `as_of`（例如 `"2026-11-02"`）。
- **採購串接流程**：搭配應付三單比對與表格匯入外掛，涵蓋從報價比對到發票對帳的完整流程。

## FAQ

**在 `as_of` 當日到期的報價算過期嗎？**
不算。過期判定為 `valid_until < as_of`，因此在 `as_of` 當日仍屬有效報價。

**會自動聯網取得即時匯率嗎？**
不會。內建匯率（`CNY 1.00 / USD 7.20 / EUR 7.80`）為確定性離線占位值，如需最新匯率請透過 `fx_rates` 傳入。

**同一供應商與物料重複匯入會怎樣？**
`rfq_ingest` 會覆蓋該 `supplier + material` 組合的舊紀錄，而不會產生重複項目。

## 生態與互通

- 使用 `rfq_*` 工具命名空間，可與 `dsh-ap-three-way`、`dsh-table-ingest` 搭配使用。
- 完整 PerryLink DSH 外掛目錄請參閱 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 會執行 `lint`、`typecheck`、`test`、`check:readmes` 與 `gate`。採用 [Apache License 2.0](LICENSE) 授權條款（詳見 `NOTICE` 與 `THIRD-PARTY-NOTICES`）。本專案為社群外掛，與 DeepSeek 無官方關聯。

<!-- automd:footer -->
<!-- /automd:footer -->
