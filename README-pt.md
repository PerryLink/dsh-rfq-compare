# dsh-rfq-compare

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Zero dependências de execução, matemática em centavos inteiros, sem chamadas de rede
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **2,888** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-rfq-compare); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

![dsh-rfq-compare tool result card screenshot](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## Visão geral

`dsh-rfq-compare` é um plugin local de comparação de cotações RFQ de fornecedores para o DeepSeek Harness. Ele ingere cotações CSV ou JSON de múltiplos fornecedores, converte preços para centavos inteiros de CNY, classifica a menor e a segunda menor proposta com diferenças de preço e faixas de prazo de entrega por material, sinaliza cotações abaixo do custo, acima do orçamento e expiradas sem excluí-las automaticamente e exporta um CSV comparativo com soma de verificação SHA-256.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. Configuração mínima (`cordis.patch.yml`, nenhuma chave de plugin necessária):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. Verifique com o exemplo incluído:

```sh
node samples/quickstart/run.mjs --check
```

Desinstale com `dsh plugin --profile web remove dsh-rfq-compare`.

## Capacidades principais

- **Classificação de propostas por material**: `rfq_compare` ordena cotações pelo preço unitário equivalente em CNY (menor prazo de entrega desempata) e informa menor proposta, segunda menor, diferença (centavos e pontos-base), limites de prazo de entrega, contagem de fornecedores e `rank`.
- **Matemática em centavos inteiros e câmbio configurável**: Calcula todos os preços em centavos inteiros (aceitando `unit_price_cents` ou `unit_price` com 2 casas decimais); inclui taxas de referência (`CNY 1.00 / USD 7.20 / EUR 7.80`) substituíveis via `fx_rates`.
- **Três sinalizadores de anomalia não destrutivos**: Sinaliza cotações `below_cost`, `over_budget` e `expired` em relação a `cost_lines`, `budgets` e `as_of` fornecidos pelo usuário (padrão hoje em UTC), mantendo todas as cotações classificadas para revisão humana.
- **Exportação CSV verificável**: `rfq_export` grava uma linha por material em CSV RFC 4180 (com neutralização de fórmulas do Excel) em `$DSH_HOME/dsh-rfq-compare/exports/` e retorna caminho, `sha256`, contagem de linhas e bytes.

## Como funciona

![dsh-rfq-compare workflow diagram](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

Cotações CSV ou JSON são validadas e armazenadas na memória do processo pelo `rfq_ingest` (substituindo pares duplicados de `supplier + material` e atribuindo `Q001`…); `rfq_compare` converte valores para centavos de CNY e constrói o ranking por material e a matriz de anomalias; `rfq_export` persiste a tabela comparativa via `safeExportPath`.

![dsh-rfq-compare quickstart terminal output](docs/assets/quickstart.png)

## Comandos, ferramentas e interface

Este é um plugin de ferramentas apenas no host, sem comandos slash, rotas web ou slots de UI no cliente. Ele registra 3 ferramentas:

| Ferramenta | Nível de risco | Descrição |
|---|---|---|
| `rfq_ingest` | R0 somente leitura | Ingere cotações CSV ou JSON em memória, valida campos e atribui `quote_id` |
| `rfq_compare` | R0 somente leitura | Compara cotações por material com diferenças, prazos de entrega e sinalizadores de anomalia |
| `rfq_export` | R1 escrita local | Exporta o CSV comparativo por material para `$DSH_HOME/dsh-rfq-compare/exports/` com `sha256` |

Consulte [docs/configuration.md](docs/configuration.md) para argumentos completos das ferramentas, cabeçalhos CSV e códigos de erro.

## Configuração

Nenhuma chave de configuração Schemastery é necessária. Passe `as_of`, `cost_lines`, `budgets`, `fx_rates` e `filename` em cada chamada de ferramenta e use `DSH_RFQ_COMPARE_HOME` para substituir a raiz de exportação em testes. Consulte [docs/configuration.md](docs/configuration.md) para detalhes.

## Limites de segurança, permissões e limitações conhecidas

- **Offline e zero dependências**: Zero dependências de execução, sem busca de câmbio ao vivo, sem chamadas de LLM e sem envios externos. Os arquivos fonte de cotação permanecem somente leitura; cotações em memória são limpas ao sair; apenas `rfq_export` grava em `exports/`.
- **Escopo comercial**: Compara apenas preços cotados — exclui frete, tarifas, impostos, condições de pagamento, MOQ, preços escalonados e conversões de unidade de medida.
- **Revisão humana necessária**: As taxas de câmbio integradas são valores estáticos de referência; forneça `fx_rates`, `cost_lines` e `budgets` atuais explicitamente em revisões reais de compras.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| Dependências de execução | Nenhuma (zero dependências de execução) |
| Plataforma | Qualquer ambiente executando DSH (ESM puro) |

## Extensões e uso avançado

- **Comparações históricas reproduzíveis**: Passe tanto `fx_rates` (ex.: `{ "USD": 7.25, "EUR": 7.85 }`) quanto `as_of` (ex.: `"2026-11-02"`) para `rfq_compare` e `rfq_export`.
- **Pipeline de compras**: Combine com plugins de conferência AP de três vias e ingestão de planilhas para cobrir da comparação de cotações à conciliação de faturas.

## Perguntas frequentes

**Uma cotação que expira em `as_of` é considerada expirada?**  
Não. A expiração verifica `valid_until < as_of`, portanto cotações válidas em `as_of` permanecem ativas.

**As taxas de câmbio são obtidas ao vivo?**  
Não. As taxas integradas (`CNY 1.00 / USD 7.20 / EUR 7.80`) são valores determinísticos offline; passe `fx_rates` para taxas atuais.

**O que acontece se eu ingerir outra cotação para o mesmo fornecedor e material?**  
`rfq_ingest` substitui a entrada anterior desse par `supplier + material` em vez de criar duplicatas.

## Ecossistema e interoperabilidade

- Usa o namespace de ferramentas `rfq_*` e combina com [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) e [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest).
- Veja [docs/family.md](docs/family.md) para o catálogo completo de 99 plugins PerryLink DSH.

## Desenvolvimento e licença

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` executa `lint`, `typecheck`, `test` e `gate`. Licenciado sob [Apache License 2.0](LICENSE) (veja também `NOTICE` e `THIRD-PARTY-NOTICES`). Plugin comunitário, não afiliado à DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
