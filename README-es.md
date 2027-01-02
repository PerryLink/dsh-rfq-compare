# dsh-rfq-compare

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Cero dependencias de ejecución, aritmética en centavos enteros, sin llamadas de red
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **2,888** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-rfq-compare); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

![dsh-rfq-compare tool result card screenshot](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## Descripción general

`dsh-rfq-compare` es un complemento local de comparación de cotizaciones RFQ de proveedores para DeepSeek Harness. Ingiere cotizaciones CSV o JSON de múltiples proveedores, convierte los precios a centavos enteros de CNY, clasifica la oferta más baja y la segunda más baja con diferencias de precio y rangos de plazo de entrega por material, marca las cotizaciones por debajo del costo, por encima del presupuesto y vencidas sin excluirlas automáticamente, y exporta un CSV comparativo con suma de comprobación SHA-256.

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. Configuración mínima (`cordis.patch.yml`, no se requieren claves a nivel de complemento):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. Verifica con el ejemplo incluido:

```sh
node samples/quickstart/run.mjs --check
```

Desinstala con `dsh plugin --profile web remove dsh-rfq-compare`.

## Capacidades principales

- **Clasificación de ofertas por material**: `rfq_compare` ordena las cotizaciones por precio unitario equivalente en CNY (el plazo de entrega más corto desempata) e informa la oferta más baja, la segunda más baja, la diferencia (centavos y puntos básicos), límites de plazo de entrega, número de proveedores y `rank`.
- **Aritmética en centavos enteros y tipos de cambio configurables**: Calcula todos los precios en centavos enteros (aceptando `unit_price_cents` o `unit_price` con 2 decimales); incluye tipos de referencia (`CNY 1.00 / USD 7.20 / EUR 7.80`) reemplazables mediante `fx_rates`.
- **Tres marcas de anomalía no destructivas**: Marca las cotizaciones `below_cost`, `over_budget` y `expired` respecto a `cost_lines`, `budgets` y `as_of` proporcionados por el usuario (por defecto hoy en UTC), manteniendo todas las cotizaciones clasificadas para revisión humana.
- **Exportación CSV verificable**: `rfq_export` escribe una fila por material en CSV RFC 4180 (con neutralización de fórmulas de Excel) en `$DSH_HOME/dsh-rfq-compare/exports/` y devuelve ruta, `sha256`, recuento de filas y bytes.

## Cómo funciona

![dsh-rfq-compare workflow diagram](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

Las cotizaciones CSV o JSON se validan y almacenan en la memoria del proceso mediante `rfq_ingest` (reemplazando pares duplicados de `supplier + material` y asignando `Q001`…); `rfq_compare` convierte los importes a centavos de CNY y construye la clasificación por material y la matriz de anomalías; `rfq_export` guarda la tabla comparativa mediante `safeExportPath`.

![dsh-rfq-compare quickstart terminal output](docs/assets/quickstart.png)

## Comandos, herramientas e interfaz

Este es un complemento de herramientas solo en el host, sin comandos slash, rutas web ni espacios de interfaz de cliente. Registra 3 herramientas:

| Herramienta | Nivel de riesgo | Descripción |
|---|---|---|
| `rfq_ingest` | R0 solo lectura | Ingiere cotizaciones CSV o JSON en memoria, valida los campos y asigna `quote_id` |
| `rfq_compare` | R0 solo lectura | Compara cotizaciones por material con diferencias, plazos de entrega y marcas de anomalía |
| `rfq_export` | R1 escritura local | Exporta el CSV comparativo por material a `$DSH_HOME/dsh-rfq-compare/exports/` con `sha256` |

Consulta [docs/configuration.md](docs/configuration.md) para ver los argumentos completos de las herramientas, encabezados CSV y códigos de error.

## Configuración

No se requieren claves de configuración de Schemastery. Pasa `as_of`, `cost_lines`, `budgets`, `fx_rates` y `filename` en cada llamada a la herramienta, y usa `DSH_RFQ_COMPARE_HOME` para anular la raíz de exportación en pruebas. Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Límites de seguridad, permisos y limitaciones conocidas

- **Sin conexión y cero dependencias**: Cero dependencias de ejecución, sin obtención de tipos de cambio en vivo, sin llamadas a LLM y sin cargas externas. Los archivos fuente de cotización permanecen en solo lectura; las cotizaciones en memoria se borran al salir; solo `rfq_export` escribe en `exports/`.
- **Alcance comercial**: Compara únicamente precios cotizados; excluye fletes, aranceles, impuestos, condiciones de pago, MOQ, precios escalonados y conversiones de unidades de medida.
- **Revisión humana requerida**: Los tipos de cambio integrados son valores de referencia estáticos; proporciona explícitamente `fx_rates`, `cost_lines` y `budgets` reales para revisiones de compras reales.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25 || >=26.13.1` |
| Dependencias de ejecución | Ninguna (cero dependencias de ejecución) |
| Plataforma | Cualquier entorno que ejecute DSH (ESM puro) |

## Extensiones y uso avanzado

- **Comparaciones históricas reproducibles**: Pasa tanto `fx_rates` (p. ej., `{ "USD": 7.25, "EUR": 7.85 }`) como `as_of` (p. ej., `"2026-11-02"`) a `rfq_compare` y `rfq_export`.
- **Flujo de compras**: Combínalo con complementos de conciliación AP de tres vías e ingesta de hojas de cálculo para cubrir desde la comparación de cotizaciones hasta la conciliación de facturas.

## Preguntas frecuentes

**¿Se considera vencida una cotización que expira en `as_of`?**  
No. El vencimiento evalúa `valid_until < as_of`, por lo que las cotizaciones válidas en `as_of` siguen activas.

**¿Se obtienen los tipos de cambio en tiempo real?**  
No. Los tipos integrados (`CNY 1.00 / USD 7.20 / EUR 7.80`) son valores de referencia deterministas sin conexión; pasa `fx_rates` para tipos actuales.

**¿Qué ocurre si ingiero otra cotización para el mismo proveedor y material?**  
`rfq_ingest` reemplaza la entrada anterior para ese par `supplier + material` en lugar de crear duplicados.

## Ecosistema e interoperabilidad

- Usa el espacio de nombres de herramientas `rfq_*` y se combina con [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) y [dsh-table-ingest](https://github.com/PerryLink/dsh-table-ingest).
- Consulta [docs/family.md](docs/family.md) para el catálogo completo de 99 complementos PerryLink DSH.

## Desarrollo y licencia

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` ejecuta `lint`, `typecheck`, `test` y `gate`. Licenciado bajo [Apache License 2.0](LICENSE) (consulta también `NOTICE` y `THIRD-PARTY-NOTICES`). Complemento comunitario, no afiliado a DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
