# dsh-rfq-compare 市场详情页

面向 DeepSeek Harness 的纯本地供应商询报价对比插件：读取多供应商 CSV/JSON 报价，折算为人民币整数分，按物料输出最低价、次低价、价差（分与基点）与交期区间，标记低于成本线、超预算与已过期条目（不自动剔除），并导出带 SHA-256 校验值的比价表 CSV。

## 核心亮点

- **按物料比价排序**：`rfq_compare` 按人民币等价单价排序（同价按交期优先），返回最低/次低价、价差、交期范围、供应商数量与排名。
- **整数分计算与可覆写汇率**：全程整数分运算，内置占位汇率（`CNY 1.00 / USD 7.20 / EUR 7.80`），支持通过 `fx_rates` 传入实际汇率。
- **三类非破坏性异常标记**：根据用户传入的 `cost_lines`、`budgets` 与 `as_of` 标记 `below_cost`、`over_budget`、`expired`，全部报价保留在排名中供人工复核。
- **可核验 CSV 导出**：`rfq_export` 将每物料一行写入 `$DSH_HOME/dsh-rfq-compare/exports/`（含公式中和处理）并返回路径、`sha256`、行数与字节数。

## 工具清单

| 工具 | 风险级别 | 说明 |
|---|---|---|
| `rfq_ingest` | R0 只读 | 导入 CSV/JSON 报价至内存，校验字段并分配 `quote_id` |
| `rfq_compare` | R0 只读 | 按物料比较报价，输出价差、交期与异常标记 |
| `rfq_export` | R1 本地写入 | 导出比价 CSV 至 `$DSH_HOME/dsh-rfq-compare/exports/` 并返回 `sha256` |

## 快速体验

```sh
dsh plugin --profile web add dsh-rfq-compare
```

示例提示词（基于 `samples/quickstart/input/quotes.csv`）：

> 把这三家供应商的报价按物料比一比，标出低于成本线、超预算和有效期已过的，再导出一张比价表。

## 安全与边界

- 零运行时依赖、不联网拉取实时汇率、不调用 LLM、不上传数据；源报价文件只读，内存数据随进程退出清空，仅 `rfq_export` 写入 `exports/`。
- 仅对比报价单价，不含运费、关税、税率、账期、MOQ、阶梯价与计量单位换算；真实采购评审请显式传入实时 `fx_rates`、`cost_lines` 与 `budgets`。
