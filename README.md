<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png" width="100%" alt="dsh-rfq-compare 真实工具结果卡片：DeepSeek Harness Web UI 中 rfq_compare 工具调用展开后的输入参数与工具真实返回的询价比价结果（4 种物料 / 12 条报价 / 3 家供应商；低于成本 2 条、超预算 2 条、已过期 2 条；同一轮还有 12 条报价入库与 4 行 CSV 导出）">

<sub>真实截图（2026-12-13，DSH <code>dsh-v0.3.0-rc.1</code>）：Web UI 对 <code>rfq_compare</code> 工具结果的真实渲染——同一轮里三个真实调用依次是 ingest（12 条报价入库）、compare（输入 as_of 2026-11-02、4 条成本线与 4 条预算；输出 4 种物料 / 12 条报价 / 3 家供应商，低于成本 2 条、超预算 2 条、已过期 2 条）与 export（4 行 CSV 导出）；展开的卡片显示 compare 的真实输入与输出。会话由真实工具输出构造成 fixture，再交给宿主读取与渲染，非示意图。</sub>

# dsh-rfq-compare

**把多家供应商对同一批物料的报价压进一张表：谁最低、差多少、交期多长，哪条低于成本线、超预算或已经过期。**

面向 DeepSeek Harness 的询价比价插件：金额全程整数分、汇率是写死的占位值、异常只做标记不自动淘汰，最后导出一张采购能复核的 CSV——不联网、不调用模型、不上传报价。

最近一次核验：DeepSeek Harness `dsh-v0.3.0-rc.4`（2026-12-18）。

[安装](#三步上手) · [配置](#配置) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#兼容性)
[![npm](https://img.shields.io/npm/v/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-rfq-compare/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#兼容性)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-rfq-compare?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-rfq-compare?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare?ref=badge)

```sh
dsh plugin --profile <profile> add dsh-rfq-compare
```

</div>

<sub>社区插件，与 DeepSeek 官方无关。唯一仓库：<https://github.com/PerryLink/dsh-rfq-compare>。</sub>

## 它是什么

同一物料，三家供应商报三个价，还可能混着 CNY / USD / EUR、交期长短不一、有的已经过期。`dsh-rfq-compare` 把这份报价表读进来，先统一成整数分、再按占位汇率折算成 CNY，然后按物料排出最低价、次低价、价差与交期区间，并给每条报价标上「低于成本线 / 超预算 / 有效期已过」三类异常；需要留档时，再把比价结果写成一张 CSV，附带 sha256。全程在本机内存与本地目录里完成，不联网、不调用模型。

> **状态：alpha / 公开合成 / partial / not counted / 非 GA。** 不含客户数据、客户证据，也不作生产可用声明。

### 适合 / 不适合

- **适合**：询价后收到 2～10 家供应商、同一物料多家报价的比价；需要把「谁最低、差多少、交期多久、有没有低于成本或超预算」一次说清楚；需要一张能交给采购经理复核的 CSV。
- **不适合**：招投标评分、供应商准入、合同条款审查；需要实时汇率、税率、运费、关税的到岸成本；把报价写进 ERP 或自动下单；用模型“猜”一个不存在的价格。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-light.svg" width="100%" alt="dsh-rfq-compare 比价链路：CSV 与 JSON 双通道汇入 rfq_ingest，金额统一为整数分，按物料×供应商排成记分矩阵，三类异常进入只标记不淘汰的边界侧栏，最后由 rfq_export 写出带 sha256 的本地 CSV">
</picture>

<sub>双通道报价 → 整数分归一 → 物料记分矩阵 → 本地 CSV 凭证；异常只标记、不自动淘汰，输入文件只读。</sub>

## 三步上手

1. **安装**（三选一）：

   ```sh
   # npm 通道（推荐，已发布版本）
   dsh plugin --profile <profile> add dsh-rfq-compare
   # git 通道（最新 main）
   dsh plugin --profile <profile> add github:PerryLink/dsh-rfq-compare
   # tarball 通道：本仓库 pnpm pack 之后
   dsh plugin --profile <profile> add ./dsh-rfq-compare-<version>.tgz
   ```

2. **最小配置**：本插件在 profile 里没有配置键，`cordis.patch.yml` 只插入一行即可：

   ```yaml
   - insert:
       - id: dsh-rfq-compare
         name: 'dsh-rfq-compare'
   ```

3. **验证已生效**：

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-rfq-compare
   ```

   再跑一遍自带样例，确认比价与导出链路正常：

   ```sh
   node samples/quickstart/run.mjs --check
   ```

**卸载**：`dsh plugin --profile <profile> remove dsh-rfq-compare`（或从 profile patch 删掉该行）。

## 核心能力

- **按物料比价** —— 同一物料的多家报价排成一张表：最低价、次低价、价差（分与基点）、交期区间、供应商数量，每条报价带从 1 开始的 `rank`。
- **整数分金额** —— 内部一律整数分（`1234` = 12.34），避免浮点误差；只给「元」的上游可以用 `unit_price: 12.34` 精确换算。
- **占位汇率、可覆盖** —— `CNY 1.00 / USD 7.20 / EUR 7.80` 是写死的占位汇率，只为让跨币种比价可复现；当天汇率用 `fx_rates` 传入，不做实时行情。
- **三类异常标记** —— 低于成本线、超预算、有效期已过都只是**标记**，报价仍然参与排序，由采购人员决定是否剔除。
- **可复核的 CSV 导出** —— `rfq_export` 每个物料一行，写到 `$DSH_HOME/dsh-rfq-compare/exports/`，返回路径、`sha256`、行数与字节数；原报价文件只读。
- **稳定 quote_id 与错误码** —— 导入即分配 `Q001`… 的稳定编号；错误一律是 `E_RFQ_*` 稳定码，不静默吞掉。
- **R0 / R1 风险分级** —— `rfq_ingest`、`rfq_compare` 是 R0（只读文件 + 进程内状态）；只有 `rfq_export` 是 R1（本地写）。

## 输入

- **报价 CSV**：表头至少要有 `supplier,material,qty,currency,lead_time_days,valid_until`，金额列用 `unit_price_cents`（整数分，推荐）或 `unit_price`（元，最多两位小数）；`note` 可选。
- **或 JSON 报价数组**：字段与 CSV 列一致，适合从别的系统直接传。
- **可选假设**：`cost_lines`（物料成本线，CNY 分/件）、`budgets`（物料预算，CNY 分/该数量）、`fx_rates`（覆盖占位汇率）、`as_of`（判定有效期的日期，默认今天 UTC）。
- 数量必须是 **> 0 的整数**；单价必须是 **> 0 的整数分**；日期必须写成 `YYYY-MM-DD`。
- 同一 `supplier + material` 重复导入会**替换**上一条，不会产生重复行；同一物料的不同供应商各自保留。

## 输出

- `rfq_ingest`：`{ added, updated, total, quotes[] }`，每条报价带稳定的 `quote_id`（`Q001`…）。
- `rfq_compare`：按物料排序的比价结果，每个物料含：
  - `lowest` / `second_lowest`：按**折算成 CNY 后的单价**排序，同价时交期短的优先；
  - `price_spread_cents` / `price_spread_bp`：最低价与次低价的差额（分与基点）；
  - `lead_time_days: { min, max }`、`supplier_count`、全部报价的 `rank`；
  - `anomalies.below_cost[]`、`anomalies.over_budget`、`anomalies.expired[]`。
- `rfq_export`：一张 CSV（每个物料一行），写到 `$DSH_HOME/dsh-rfq-compare/exports/`，返回路径、`sha256`、行数与字节数。原报价文件只读，不会被修改。

## 比价规则

1. **统一到 CNY 再排序**：`unit_price_cents × 汇率基点 ÷ 10000`，四舍五入到整数分。占位汇率是 `CNY 1.00 / USD 7.20 / EUR 7.80`，只用于演示；要换成自己的汇率，在 `rfq_compare` / `rfq_export` 里传 `fx_rates: { "USD": 7.25 }`。
2. **最低价 = 折算后单价最低**；同价时交期短的排前面，再按供应商名稳定排序。**次低价**是排序后的第二条。
3. **价差** = 次低价 − 最低价（分）；**价差基点** = 价差 ÷ 最低价 × 10000。
4. **低于成本线**：某条报价的折算单价 < `cost_lines` 里该物料的成本线，逐条列出差额。
5. **超预算**：该物料**最低价报出的总价**（数量 × 折算单价）> `budgets` 里该物料的预算，给出预算、最低总价与差额。
6. **有效期已过**：`valid_until < as_of`；等于 `as_of` 当天不算过期。
7. 三类异常是**标记**，不是自动淘汰：报价仍然参与排序，由采购人员决定是否剔除。

## 工具

工具名与参数名是稳定 API，保持英文；说明为中文。

| 工具 | 用途 | 风险 |
|---|---|---|
| `rfq_ingest` | 从 CSV 或 JSON 导入报价；同一供应商+物料替换；校验币种/数量/单价/日期 | R0 |
| `rfq_compare` | 按物料输出最低价、次低价、价差、交期、占位汇率换算与三类异常 | R0 |
| `rfq_export` | 把比价结果写成 CSV（`safeExportPath`），返回路径与 sha256 | R1 local write |

### 报价 CSV 表头

```csv
supplier,material,qty,unit_price_cents,currency,lead_time_days,valid_until,note
DEMO-SUP-A,MAT-1001,100,125000,CNY,14,2026-12-31,"annual frame price, CNY"
DEMO-SUP-B,MAT-1001,100,17200,USD,21,2026-12-15,"USD quote, locked Q4"
```

`unit_price_cents` 与 `unit_price` 二选一：前者是整数分，后者是元（最多两位小数），内部都会换算成整数分。

### 三个工具的调用面

```sh
# 1) 导入报价
#    工具面：rfq_ingest({ csv_text: "..." })
#    或：rfq_ingest({ quotes: [{ supplier, material, qty, unit_price_cents, currency, lead_time_days, valid_until }] })

# 2) 比价（带成本线、预算与固定日期）
#    工具面：rfq_compare({ as_of: "2026-11-02", cost_lines: [...], budgets: [...] })

# 3) 导出 CSV
#    工具面：rfq_export({ as_of: "2026-11-02", cost_lines: [...], budgets: [...], filename: "rfq-compare.csv" })
```

## 示例

直接复制下面这句给它：

> 把这三家供应商的报价按物料比一比，标出低于成本线、超预算和有效期已过的，再导出一张比价表。

用自带样例复跑并核对金标：

```sh
node samples/quickstart/run.mjs --check
```

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/quickstart.png" width="100%" alt="dsh-rfq-compare 快速开始命令的终端输出示意渲染：12 条报价、4 个物料、三类异常与导出的 CSV 行数">

![dsh-rfq-compare 快速开始命令的终端输出示意渲染：12 条报价、4 个物料、三类异常与导出的 CSV 行数](https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-demo.gif)

*同一段命令输出的示意动图版本（Illustrative mockup）。*

样例是 3 家供应商 × 4 个物料、共 12 条报价的合成数据（`DEMO-SUP-*` / `MAT-100*`），故意混用 CNY / USD / EUR，并各留一条低于成本线、超预算、有效期已过的记录，让三类异常都能被真实跑出来。金标 `samples/quickstart/expected/result.json` 由 `node samples/quickstart/run.mjs --json` 真实产生，不是手写；截图就是上面这条命令的真实输出。

## 验收证据

公开/合成 fixture 在 `samples/quickstart/`；`ACCEPTANCE.csv` 记录 16 项检查，除 quickstart 行外均为 `counted=false`。

| req_id | metric | threshold | actual | pass | source | counted |
|---|---|---|---|---|---|---|
| RFQ-A02 | compare 4 materials | 4/12/3 | 4/12/3 | true | public/synthetic | false |
| RFQ-A03 | lowest/second/spread | Q002/Q001/1160 | Q002/Q001/1160 | true | public/synthetic | false |
| RFQ-A14 | CSV export | 4 rows + sha256 | 4 rows/14862e9b3dac | true | public/synthetic | false |
| PS1-QS01 | quickstart golden | 1/1 | 1 | true | synthetic/quickstart | true |

*这是 fixture 支撑的验收行，不是客户运行；没有编造输出。*

## 配置

本插件**在 profile 里没有配置键**：`cordis.patch.yml` 只有一行 `insert`，没有 `config` 段。可调项全部在每次调用的入参里，外加一个测试用的环境变量。

| 参数 / 变量 | 默认值 | 含义 |
|---|---|---|
| `as_of` | 今天（UTC） | 判定有效期的基准日；`valid_until < as_of` 才算过期，等于当天仍然有效 |
| `cost_lines` | 使用者提供 | 物料成本线（CNY 分/件）；必须由使用者提供，本包不猜、不从历史数据推断 |
| `budgets` | 使用者提供 | 物料预算（CNY 分/该数量），用于「超预算」标记 |
| `fx_rates` | `CNY 1.00 / USD 7.20 / EUR 7.80` | 覆盖占位汇率，形如 `{ "USD": 7.25 }`（1 单位外币 = 多少 CNY） |
| `filename` | — | `rfq_export` 的导出文件名，只允许 `[A-Za-z0-9._-]`；目录固定为 `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_HOME` | 宿主注入 | 写根：`$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_RFQ_COMPARE_HOME` | 未设置 | 覆盖本地写根（测试用），默认严格等于 `$DSH_HOME/dsh-rfq-compare` |

<details>
<summary>完整可调项（按工具）</summary>

| 工具 | 入参 | 必填 | 说明 |
|---|---|---|---|
| `rfq_ingest` | `csv_text` | 二选一 | 整段 CSV 文本，表头见「报价 CSV 表头」 |
| `rfq_ingest` | `quotes[]` | 二选一 | JSON 报价数组，字段与 CSV 列一致 |
| `rfq_compare` | `as_of` | 否 | `YYYY-MM-DD`，默认今天（UTC） |
| `rfq_compare` | `cost_lines[]` | 否 | 成本线假设，CNY 分/件 |
| `rfq_compare` | `budgets[]` | 否 | 预算假设，CNY 分/该数量 |
| `rfq_compare` | `fx_rates` | 否 | 汇率覆盖，未知币种键会报 `E_RFQ_CURRENCY` |
| `rfq_export` | 上述全部 + `filename` | 否 | 文件名只允许 `[A-Za-z0-9._-]`；路径逃逸报 `E_RFQ_PATH_INVALID` / `E_RFQ_PATH_NOT_ALLOWED` |

</details>

## FAQ

<details>
<summary>为什么金额要用整数分？</summary>

`0.1 + 0.2 !== 0.3` 在浮点里成立；比价要精确到分，所以内部一律用整数分。CSV 里写 `unit_price_cents: 1234` 表示 12.34；如果上游只给元，可以用 `unit_price: 12.34`，本包会精确换算成 1234 分。

</details>

<details>
<summary>汇率是实时的吗？</summary>

不是。`CNY 1.00 / USD 7.20 / EUR 7.80` 是写死的占位汇率，只为让跨币种比价有一个可复现的基线。真实业务请在 `fx_rates` 里传当天的汇率，并在复核记录里注明来源；本包不联网取汇率。

</details>

<details>
<summary>报价会存到磁盘吗？</summary>

`rfq_ingest` 只写进程内内存表，进程结束就没了；只有 `rfq_export` 会把**比价结果**写到 `$DSH_HOME/dsh-rfq-compare/exports/`。原始报价 CSV 只读，不会被修改。需要长期留存原始报价，请自己另存。

</details>

<details>
<summary>同一物料有多家报价，怎么排序？</summary>

先按折算成 CNY 的单价升序；单价相同看交期（短的优先）；再按供应商名稳定排序。最低价和次低价都是这个排序的前两条，报价详情里的 `rank` 从 1 开始。

</details>

<details>
<summary>有效期当天算过期吗？</summary>

不算。判定是 `valid_until < as_of`；`valid_until == as_of` 仍然有效。`as_of` 不传时用当天（UTC）。

</details>

<details>
<summary>会改我的文件或上传数据吗？</summary>

不会。只读你指定的报价和假设文件；只在本地写 `$DSH_HOME/dsh-rfq-compare/exports/`；不联网、不调用模型、不上传。

</details>

## 权限与安全边界

- 读：用户指定的报价 CSV / JSON，以及可选的成本线与预算假设（样例 `samples/quickstart/input/quotes.csv`、`samples/quickstart/input/assumptions.json`）；不读其他目录。
- 写：只在 `rfq_export` 时写 `$DSH_HOME/dsh-rfq-compare/exports/`；`rfq_ingest` 只改进程内内存表，不落盘。
- 联网：否。
- 外部系统：无。不调用汇率接口、不调用模型、不上传报价。

`rfq_ingest`、`rfq_compare` 标 **R0**（只读文件 + 进程内状态）；`rfq_export` 标 **R1**（本地写，只写 `$DSH_HOME/dsh-rfq-compare` 下的 `exports/`）。可用 `DSH_RFQ_COMPARE_HOME` 覆盖本地写根目录（测试用），默认严格等于 `$DSH_HOME/dsh-rfq-compare`。

- **输入只读**：原始报价文件不会被改写；要留档请自己另存一份。
- **单点写入**：唯一的写面是 `exports/`，文件名由 `safeExportPath` 校验，路径逃逸被拒绝。
- **无网络、无模型调用、不上传**：不调用汇率接口，也不让模型“生成”价格。
- **错误不静默**：所有失败路径都带稳定 `E_RFQ_*` 码与一句人话的下一步动作。

## 已知限制

- 只做**报价层面的比价**：不评估供应商资质、不评分、不生成中标建议、不做合同或招投标合规判断。
- 汇率是占位值；不含运费、关税、税率、付款条件、最小起订量、阶梯价。跨币种结论只用于初筛。
- 不做单位换算（件/箱/公斤）；同一物料必须用同一计量单位报价，否则比价没有意义。
- 成本线与预算必须由使用者提供；本包不猜、不从历史数据推断。
- 报价只存在进程内，重启后需要重新 `rfq_ingest`。
- 导出 CSV 在对逗号、引号、换行做 RFC 4180 转义的同时，会对以 `=`、`+`、`-`、`@`、制表/回车/换行开头的公式形态文本加 `'` 前缀（普通数字保持不变）。
- 只在本机读写；不联网、不调用模型、不上传。
- 仅公开/合成样例；alpha/partial、not counted，不作 GA 或生产可用声明。

## 兼容性

| 维度 | 状态 |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| 平台 | 所有平台；只读写本地文件 |
| 数据 | 不联网、不调用模型、不上传 |
| 运行时依赖 | 无；使用宿主提供的 `@deepseek-ai/dsh-tools` / `@deepseek-ai/cordis` |

## 出错怎么办

常见错误码：`E_RFQ_EMPTY`（空表）、`E_RFQ_QTY`（数量不是正整数）、`E_RFQ_CURRENCY`（币种不是 CNY/USD/EUR）、`E_RFQ_PRICE`（单价不是正整数分）、`E_RFQ_DATE`（日期非法）、`E_RFQ_CSV`（CSV 表头/列数/引号问题）、`E_RFQ_PATH_INVALID`（导出文件名不安全）。完整症状与动作见 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)。

## 生态与质量

- [dshfind 插件页](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare)（安装量与排名）
- [npm 包页](https://www.npmjs.com/package/dsh-rfq-compare)（已发布版本与下载量）
- [CI 工作流](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml)（每次 push 跑 build / lint / typecheck / test / gate）
- [领域索引](https://perrylink.github.io/dsh-plugins/)（PerryLink 采购与供应链插件入口）
- [生态实测知识库](https://perrylink.github.io/dsh-plugin-guide/)：插件开发指南 · 选型实测数据 · 维护取舍判据

## 开发

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck
node --test test/*.test.mjs
node scripts/gate.mjs
```

当前版本 `0.2.13` · 37 项测试（`node --test test/*.test.mjs`）。发布门是 `pnpm gate`：先跑元数据与 README 检查（`scripts/lint.mjs`），再跑验收（`scripts/acceptance.mjs`），最后核对 `ACCEPTANCE.csv` 每一行 `pass=true`。

README 的 hero 已换成**真实工具结果截图** `docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png`：工具在 `samples/quickstart` 自带样例上的真实输出经 `make-session.mjs` 构造成宿主校验通过的 v4 会话 fixture，再由隔离 `DSH_HOME` 中的 DSH v0.3.0-rc.1 Web UI 渲染并用 Playwright 截图（2026-12-13；采集管线见 [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)）。程序生成的旧 hero、流程图与演示图保留在 `docs/assets/` 供外链使用。

配图由 [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) 程序化生成（Pillow hero + 手写 SVG）：产出 `dsh-rfq-compare-hero-{zh,en}-{light,dark}.webp` 与 `dsh-rfq-compare-flow-v5-{light,dark}.svg`，可重复执行；本仓没有 benchmark 数据，因此不生成实测条形图。

Topics：`deepseek-harness`, `dsh`, `dsh-plugin`, `rfq`, `quote`, `procurement`, `compare`, `csv`, `perrylink`

## 相关项目

- [dsh-pim-lint](https://github.com/PerryLink/dsh-pim-lint)（物料主数据检查）
- [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way)（发票三单匹配）
- 采购供应链职能包（同级仓库 `dsh-procurement-pack`）：询价比价 → 物料主数据 → 三单匹配
- [领域索引](https://perrylink.github.io/dsh-plugins/)

## 家族与致谢

本项目是 [PerryLink](https://github.com/PerryLink) 维护的 DeepSeek Harness 插件家族成员（全部 Apache-2.0）。如果这个插件帮到了你，**给个 star**——它不解锁任何功能，但会让下一个人更容易找到它。

- [@PerryLink](https://github.com/PerryLink) —— 创建者与维护者：比价内核、整数分金额与占位汇率、三类异常规则、验收样例与五语文档。

<details>
<summary>展开全部插件</summary>

| 插件 | 状态 |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 已退役 — 见仓库 README |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 已冻结 — 见仓库 README |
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
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 已冻结 — 见仓库 README |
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
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 已退役 — 见仓库 README |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 已退役 — 见仓库 README |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## License

[LICENSE](LICENSE)（Apache License 2.0）© 2026 dsh-rfq-compare contributors

另见 `NOTICE`、`THIRD-PARTY-NOTICES`。

<p align="center"><sub>Apache-2.0 · 社区插件，与 DeepSeek 无关。</sub></p>
