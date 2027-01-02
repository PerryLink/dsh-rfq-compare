# dsh-rfq-compare

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 零运行时依赖、整数分金额比价、无网络请求
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**2,888**（2026-11-02 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-rfq-compare)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

![dsh-rfq-compare 工具结果卡片截图](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)


### 装完后第一句试试

> 把这三家供应商的报价按物料比一比，标出低于成本线、超预算和有效期已过的，再导出一张比价表。

## 简介

`dsh-rfq-compare` 是面向 DeepSeek Harness 的本地询价比价插件。它接收 CSV 或 JSON 格式的多家供应商报价，统一折算为人民币整数分，按物料输出最低价、次低价、价差（分与基点）及交期区间，标记低于成本线、超预算和已过期三类异常（只标记不自动淘汰），并支持导出带 SHA-256 校验值的比价表 CSV。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. 最小配置（`cordis.patch.yml`，无需插件级配置键）：

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. 运行随包样例验证：

```sh
node samples/quickstart/run.mjs --check
```

卸载命令：`dsh plugin --profile web remove dsh-rfq-compare`。

**首跑对话示例**：*「用 `rfq_compare` 对随包多供应商报价样例按折算 CNY 单价排序，列出最低价、次低价、价差与最短交期。」*


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **按物料多维比价**：`rfq_compare` 按折算后 CNY 单价升序排序（同价交期短优先），输出最低价、次低价、价差（分与基点）、交期区间、供应商数与 `rank`。
- **整数分与可覆盖占位汇率**：内部全程整数分核算，支持直接输入 `unit_price_cents` 或最多 2 位小数的 `unit_price`；内置 `CNY 1.00 / USD 7.20 / EUR 7.80` 占位汇率，并可通过 `fx_rates` 传入当日汇率。
- **三类异常透明标记**：结合用户提供的 `cost_lines`、`budgets` 与 `as_of`（默认今日 UTC），逐条标记低于成本线、超预算与已过期报价，报价仍参与排序交由采购人工决策。
- **可校验 CSV 导出**：`rfq_export` 按每物料一行写出 RFC 4180 CSV（含 Excel 公式前缀中和）至 `$DSH_HOME/dsh-rfq-compare/exports/`，返回路径、`sha256`、行数与字节数。

## 工作原理

![dsh-rfq-compare 比价流程图](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

CSV 或 JSON 报价经 `rfq_ingest` 校验并写入进程内内存表（同供应商+物料自动覆盖，分配 `Q001`…）；`rfq_compare` 折算 CNY 整数分并生成物料记分矩阵与异常侧栏；`rfq_export` 通过 `safeExportPath` 落盘本地 CSV。

![dsh-rfq-compare quickstart 终端输出](docs/assets/quickstart.png)

## 命令、工具与界面

本插件为纯 Host 工具插件，不注册斜杠命令、Web 路由或客户端 UI 面板，共提供 3 个工具：

| 工具 | 风险级别 | 说明 |
|---|---|---|
| `rfq_ingest` | R0 只读 | 导入 CSV 或 JSON 报价至进程内存，校验币种/数量/单价/日期并分配 `quote_id` |
| `rfq_compare` | R0 只读 | 按物料输出最低价、次低价、价差、交期区间与三类异常标记 |
| `rfq_export` | R1 本地写 | 导出每物料一行的比价表 CSV 至 `$DSH_HOME/dsh-rfq-compare/exports/` 并返回 `sha256` |

完整工具参数、CSV 表头与错误码见 [docs/configuration.md](docs/configuration.md)。

## 配置

本插件无 Schemastery 配置键；所有业务参数（`as_of`、`cost_lines`、`budgets`、`fx_rates`、`filename`）均在工具调用时传入，测试可用 `DSH_RFQ_COMPARE_HOME` 覆盖导出根目录。完整参数与错误码见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯本地与零外联**：零外部运行时依赖，不联网拉取汇率、不调用外部模型、不上传报价；原始报价文件只读，内存批次随进程结束销毁，仅 `rfq_export` 写入 `exports/`。
- **业务口径限制**：仅做报价层面比价，不含运费、关税、税率、付款条件、最小起订量与阶梯价，也不做计量单位换算（同一物料需统一单位）。
- **人工复核边界**：内置汇率为静态占位值，真实业务需传入当日 `fx_rates`；成本线与预算需由使用者显式提供，不自动推断或生成中标结论。

## 兼容性

| 维度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 运行时依赖 | 无（零运行时依赖） |
| 平台 | 所有支持 DSH 的桌面与服务器环境（纯 ESM） |

## 扩展与进阶

- **传入当日汇率与固定基准日**：在 `rfq_compare` / `rfq_export` 中同时传入 `fx_rates: { "USD": 7.25, "EUR": 7.85 }` 与 `as_of: "2026-11-02"`，可实现可复现的跨币种历史回溯比价。
- **采购全流程衔接**：可与物料主数据检查和三单匹配插件串联，打通「询价比价 → 主数据校验 → 发票对账」链路。

## FAQ

**有效期当天算过期吗？**  
不算。过期判据为 `valid_until < as_of`，等于 `as_of` 当天仍视为有效。

**汇率是实时抓取的吗？**  
不是。`CNY 1.00 / USD 7.20 / EUR 7.80` 仅为离线可复现占位值，请通过 `fx_rates` 传入当日汇率。

**同一供应商对同一物料多次导入会重复计数吗？**  
不会。`rfq_ingest` 对同一 `supplier + material` 自动替换旧记录，仅保留最新报价。

## 生态与互操作

- 工具统一使用 `rfq_*` 命名空间，可与 [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way)、[dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest) 等采购与财务插件组合使用。
- 完整 99 个 PerryLink DSH 插件目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 依次执行 `lint`、`typecheck`、`test` 与验收门禁 `gate`。本项目采用 [Apache License 2.0](LICENSE) 开源，另见 `NOTICE` 与 `THIRD-PARTY-NOTICES`。社区插件，与 DeepSeek 官方无关。

<!-- automd:footer -->
<!-- /automd:footer -->
