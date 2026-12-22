# `dsh-rfq-compare` 配置与参考手册

本文档汇总 `dsh-rfq-compare` 的环境变量、3 个工具的参数说明、CSV/JSON 字段规范、占位汇率与错误码表。

## 1. 插件配置与环境变量

本插件无 Schemastery 配置键，在 `cordis.patch.yml` 中仅需插入一行：

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

| 环境变量 | 默认值 | 说明 |
|---|---|---|
| `DSH_HOME` | 宿主默认 | 默认导出目录父路径，写出至 `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_RFQ_COMPARE_HOME` | `$DSH_HOME/dsh-rfq-compare` | 覆盖本地写根目录（测试隔离用） |

## 2. 工具清单与参数

| 工具 | 风险 | 参数 | 说明 |
|---|---|---|---|
| `rfq_ingest` | R0 只读 | `csv_text` 或 `quotes[]`（二选一） | 导入报价至进程内内存表，同一 `supplier + material` 重复导入时覆盖旧记录，分配稳定 `quote_id`（`Q001`…） |
| `rfq_compare` | R0 只读 | `as_of`（默认今日 UTC）、`cost_lines[]`、`budgets[]`、`fx_rates` | 按物料折算 CNY 整数分并排序，输出最低价、次低价、价差（分/基点）、交期区间与三类异常标记 |
| `rfq_export` | R1 本地写 | 同 `rfq_compare` + `filename`（匹配 `[A-Za-z0-9._-]`） | 按每物料一行写出 RFC 4180 CSV（含公式前缀中和）至 `exports/`，返回路径、`sha256`、行数与字节数 |

## 3. 报价字段与占位汇率

- **CSV 必填列**：`supplier,material,qty,currency,lead_time_days,valid_until`，金额列二选一：`unit_price_cents`（整数分，推荐）或 `unit_price`（元，最多 2 位小数）；`note` 可选。
- **校验约束**：`qty` 为 `> 0` 整数；单价为 `> 0` 整数分；`valid_until` 为 `YYYY-MM-DD`；`valid_until < as_of` 判定为过期（等于当天有效）。
- **占位汇率**：内置 `CNY 1.00 / USD 7.20 / EUR 7.80`，仅用于可复现基线；生产环境请通过 `fx_rates` 传入当日汇率（如 `{ "USD": 7.25 }`）。

## 4. 常见错误码

| 错误码 | 触发场景 |
|---|---|
| `E_RFQ_EMPTY` | 报价表为空或未先调用 `rfq_ingest` |
| `E_RFQ_QTY` | 数量不是正整数 |
| `E_RFQ_CURRENCY` | 币种不在 `CNY` / `USD` / `EUR` 范围或 `fx_rates` 含未知币种 |
| `E_RFQ_PRICE` | 单价不是正整数分或小数位超过 2 位 |
| `E_RFQ_DATE` | `valid_until` 或 `as_of` 日期格式非法 |
| `E_RFQ_CSV` | CSV 表头缺失、列数不匹配或引号语法错误 |
| `E_RFQ_PATH_INVALID` / `E_RFQ_PATH_NOT_ALLOWED` | 导出文件名不安全或路径越出 `exports/` 目录 |
