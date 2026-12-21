<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png" width="100%" alt="Tarjeta real del resultado de dsh-rfq-compare: la llamada rfq_compare expandida en la interfaz web de DeepSeek Harness, con sus argumentos de entrada y el resultado de comparación de cotizaciones (4 materiales / 12 cotizaciones / 3 proveedores; 2 bajo coste, 2 sobre presupuesto, 2 caducadas; el mismo turno ingiere 12 cotizaciones y exporta un CSV de 4 filas)">

<sub>Captura real (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): representación de la interfaz web del resultado de <code>rfq_compare</code> — el mismo turno ejecuta tres llamadas reales en orden: ingest (12 cotizaciones almacenadas), compare (entrada as_of 2026-11-02, 4 líneas de coste y 4 presupuestos; salida 4 materiales / 12 cotizaciones / 3 proveedores, 2 bajo coste, 2 sobre presupuesto, 2 caducadas) y export (un CSV de 4 filas); la tarjeta desplegada muestra la entrada y la salida de compare. La sesión es un fixture construido a partir de las salidas reales de la herramienta y cargado por el host, no un mockup.</sub>

# dsh-rfq-compare

**Mete en una sola tabla las cotizaciones de varios proveedores para los mismos materiales: quién es más barato, cuánto se ahorra, cuánto tarda, y qué cotización está por debajo del coste, por encima del presupuesto o ya caducada.**

Un plugin de comparación de RFQ para DeepSeek Harness: los importes van en céntimos enteros, el tipo de cambio es un marcador de posición documentado, las anomalías son marcas y no una descalificación automática, y el resultado es un CSV que un comprador puede revisar — sin red, sin llamada al modelo, sin subir nada.

Última verificación: DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Instalar](#instalación-en-tres-pasos) · [Configuración](#configuración) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidad)
[![npm](https://img.shields.io/npm/v/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-rfq-compare/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibilidad)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-rfq-compare?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-rfq-compare/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-rfq-compare?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-rfq-compare)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-rfq-compare?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare?ref=badge)

```sh
dsh plugin --profile <profile> add dsh-rfq-compare
```

</div>

<sub>Plugin de la comunidad, no afiliado a DeepSeek. Repositorio canónico: <https://github.com/PerryLink/dsh-rfq-compare>.</sub>

## Qué es

Un material, tres proveedores, tres precios: puede haber CNY, USD y EUR mezclados, plazos de entrega distintos y alguna cotización ya vencida. `dsh-rfq-compare` lee esa tabla, normaliza todo a céntimos enteros y luego a CNY con un tipo de cambio marcador de posición, ordena por material el precio mínimo, el segundo mínimo, la diferencia y el rango de plazos, y marca cada cotización con tres clases de anomalía: **por debajo del coste / por encima del presupuesto / caducada**. Cuando hace falta dejar constancia, escribe la comparación en un CSV con su sha256. Todo ocurre en memoria del proceso y en un directorio local: sin red y sin llamada al modelo.

> **Estado: alpha / público-sintético / partial / not counted / no GA.** Sin datos de clientes, sin evidencia de clientes y sin declaración de disponibilidad para producción.

### Encaja / no encaja

- **Encaja:** comparar después de la RFQ cuando un material tiene de 2 a 10 cotizaciones; responder «quién es más barato, cuánto, con qué plazo y si algo está por debajo del coste o por encima del presupuesto»; entregar al comprador un CSV para revisar.
- **No encaja:** puntuar licitaciones, homologar proveedores, revisar contratos; coste aterrizado con tipo de cambio en vivo, flete, aranceles o impuestos; escribir en un ERP o hacer pedidos; dejar que un modelo invente un precio.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-flow-v5-light.svg" width="100%" alt="Cadena de comparación de dsh-rfq-compare: los canales CSV y JSON entran en rfq_ingest, se normalizan a céntimos enteros, se ordenan en una matriz material × proveedor, reciben tres marcas de anomalía y rfq_export escribe un CSV local con sha256">
</picture>

<sub>Dos canales de cotizaciones → céntimos enteros → matriz de puntuación por material → CSV local; las anomalías son marcas, no descalificaciones, y los archivos de entrada quedan en solo lectura.</sub>

## Instalación en tres pasos

1. **Instala** (elige un canal):

   ```sh
   # canal npm (recomendado, versiones publicadas)
   dsh plugin --profile <profile> add dsh-rfq-compare
   # canal git (último main)
   dsh plugin --profile <profile> add github:PerryLink/dsh-rfq-compare
   # canal tarball: pnpm pack en este repo y luego
   dsh plugin --profile <profile> add ./dsh-rfq-compare-<version>.tgz
   ```

2. **Configuración mínima**: no hay claves de configuración en el perfil; `cordis.patch.yml` solo inserta una fila:

   ```yaml
   - insert:
       - id: dsh-rfq-compare
         name: 'dsh-rfq-compare'
   ```

3. **Verifica que se monta**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-rfq-compare
   ```

   Después ejecuta la muestra incluida para confirmar la comparación y la exportación:

   ```sh
   node samples/quickstart/run.mjs --check
   ```

**Desinstalar**: `dsh plugin --profile <profile> remove dsh-rfq-compare` (o elimina la fila del patch del perfil).

## Capacidades clave

- **Comparación por material** — todas las cotizaciones de un material en una tabla: mínimo, segundo mínimo, diferencia (céntimos y puntos básicos), rango de plazos, número de proveedores y un `rank` por cotización que empieza en 1.
- **Céntimos enteros** — internamente todo importe es un entero de céntimos (`1234` = 12.34), así que el coma flotante nunca entra en la comparación; si el origen solo tiene unidades mayores, `unit_price: 12.34` se convierte de forma exacta.
- **Tipo de cambio marcador, sustituible** — `CNY 1.00 / USD 7.20 / EUR 7.80` es un valor fijo que hace reproducible la comparación entre monedas; el tipo del día se pasa en `fx_rates`. No hay cotización en vivo.
- **Tres clases de anomalía como marcas** — por debajo del coste, por encima del presupuesto y caducada son **marcas**, no una descalificación: las cotizaciones marcadas siguen participando en el orden y decide una persona.
- **Exportación CSV revisable** — `rfq_export` escribe una fila por material en `$DSH_HOME/dsh-rfq-compare/exports/` y devuelve la ruta, el `sha256`, el número de filas y de bytes; el archivo de cotizaciones original es de solo lectura.
- **Ids de cotización y códigos de error estables** — la importación asigna ids `Q001`… estables; todo fallo es un código `E_RFQ_*` estable y nunca se traga en silencio.
- **Etiquetas de riesgo R0 / R1** — `rfq_ingest` y `rfq_compare` son R0 (archivos de solo lectura + estado en el proceso); solo `rfq_export` es R1 (escritura local).

## Entrada

- **CSV de cotizaciones**: como mínimo `supplier,material,qty,currency,lead_time_days,valid_until`; la columna de precio es `unit_price_cents` (céntimos enteros, preferido) o `unit_price` (unidades mayores, como mucho dos decimales); `note` es opcional.
- **O un array JSON de cotizaciones** con los mismos campos, cómodo cuando otro sistema los emite.
- **Supuestos opcionales**: `cost_lines` (céntimos CNY por unidad), `budgets` (céntimos CNY para la cantidad cotizada), `fx_rates` (sustituye el marcador) y `as_of` (fecha de caducidad, por defecto hoy en UTC).
- La cantidad debe ser un entero **> 0**; el precio unitario, céntimos enteros **> 0**; las fechas van en `YYYY-MM-DD`.
- Reimportar el mismo `supplier + material` **sustituye** esa cotización; los distintos proveedores de un material se conservan todos.

## Salida

- `rfq_ingest`: `{ added, updated, total, quotes[] }`, cada cotización con un `quote_id` estable (`Q001`…).
- `rfq_compare`: resultado por material con
  - `lowest` / `second_lowest` (normalizados a CNY; a igualdad, plazo más corto),
  - `price_spread_cents` / `price_spread_bp`,
  - `lead_time_days: { min, max }`, `supplier_count` y el `rank` de cada cotización,
  - `anomalies.below_cost[]` / `anomalies.over_budget` / `anomalies.expired[]`.
- `rfq_export`: una fila CSV por material escrita en `$DSH_HOME/dsh-rfq-compare/exports/`, devolviendo ruta, `sha256`, número de filas y de bytes. El archivo de cotizaciones original es de solo lectura.

## Reglas de comparación

1. **Normalizar a CNY antes de ordenar**: `unit_price_cents × rate_bp ÷ 10000`, redondeado a céntimos enteros. Tipos marcadores: `CNY 1.00 / USD 7.20 / EUR 7.80`; se sustituyen con `fx_rates: { "USD": 7.25 }`.
2. **Mínimo** es el precio unitario normalizado más bajo; a igualdad gana el plazo más corto y luego el nombre del proveedor. **Segundo mínimo** es la fila siguiente.
3. **Diferencia** = segundo − mínimo (céntimos); **diferencia en pb** = diferencia ÷ mínimo × 10000.
4. **Por debajo del coste**: el precio unitario normalizado de una cotización queda por debajo del `cost_lines` de ese material; la brecha se informa por cotización.
5. **Por encima del presupuesto**: el total de la oferta más barata (cantidad × precio normalizado) supera el `budgets` de ese material; se informan presupuesto, total y brecha.
6. **Caducada**: `valid_until < as_of`; una cotización válida en `as_of` no está caducada.
7. Las anomalías son **marcas**, no una descalificación automática: las cotizaciones marcadas siguen participando en el orden y decide una persona.

## Herramientas

Los nombres de herramienta son API estable; las descripciones se mantienen en inglés para coincidir con la salida del runtime.

| Herramienta | Propósito | Riesgo |
|---|---|---|
| `rfq_ingest` | Importa cotizaciones desde CSV o JSON; sustituye proveedor+material; valida moneda/cantidad/precio/fecha | R0 |
| `rfq_compare` | Por material: mínimo, segundo, diferencia, plazo, cambio marcador y las tres clases de anomalía | R0 |
| `rfq_export` | Escribe el CSV de comparación con `safeExportPath`; devuelve ruta + sha256 | R1 escritura local |

### Cabecera del CSV de cotizaciones

```csv
supplier,material,qty,unit_price_cents,currency,lead_time_days,valid_until,note
DEMO-SUP-A,MAT-1001,100,125000,CNY,14,2026-12-31,"annual frame price, CNY"
DEMO-SUP-B,MAT-1001,100,17200,USD,21,2026-12-15,"USD quote, locked Q4"
```

Usa `unit_price_cents` (céntimos enteros) o `unit_price` (unidades mayores, como mucho dos decimales); ambos se convierten internamente a céntimos enteros.

### Superficie de llamada de las herramientas

```sh
# 1) ingest
#    tool: rfq_ingest({ csv_text: "..." })
#    or:   rfq_ingest({ quotes: [{ supplier, material, qty, unit_price_cents, currency, lead_time_days, valid_until }] })

# 2) compare con líneas de coste, presupuestos y as_of fijo
#    tool: rfq_compare({ as_of: "2026-11-02", cost_lines: [...], budgets: [...] })

# 3) export
#    tool: rfq_export({ as_of: "2026-11-02", cost_lines: [...], budgets: [...], filename: "rfq-compare.csv" })
```

## Ejemplo

Copia esta frase en el agente:

> Compara por material las cotizaciones de estos tres proveedores, marca las que estén por debajo del coste, por encima del presupuesto o ya vencidas, y exporta una tabla comparativa.

Reproduce la muestra incluida y compárala con el archivo de referencia:

```sh
node samples/quickstart/run.mjs --check
```

<img src="https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/quickstart.png" width="100%" alt="Salida real de terminal del comando quickstart de dsh-rfq-compare: 12 cotizaciones, 4 materiales, las tres clases de anomalía y el recuento de filas del CSV exportado">

![Salida real de terminal del comando quickstart de dsh-rfq-compare: 12 cotizaciones, 4 materiales, las tres clases de anomalía y el recuento de filas del CSV exportado](https://raw.githubusercontent.com/PerryLink/dsh-rfq-compare/main/docs/assets/dsh-rfq-compare-demo.gif)

*Mockup ilustrativo: fotogramas renderizados a partir de la salida real del comando; no es una captura de pantalla.*

*La versión animada de la misma ejecución.*

La muestra es sintética: 3 proveedores × 4 materiales = 12 cotizaciones (`DEMO-SUP-*` / `MAT-100*`), con CNY/USD/EUR mezclados a propósito, una línea por debajo del coste, dos materiales por encima del presupuesto y dos cotizaciones caducadas, de modo que se ejercitan las tres clases de anomalía. `samples/quickstart/expected/result.json` es la salida real de `node samples/quickstart/run.mjs --json`, no está escrito a mano; la captura es la salida real del comando anterior.

## Evidencia de aceptación

Las fixtures públicas/sintéticas están en `samples/quickstart/`; `ACCEPTANCE.csv` registra 16 comprobaciones, todas con `counted=false` salvo la fila de quickstart.

| req_id | metric | threshold | actual | pass | source | counted |
|---|---|---|---|---|---|---|
| RFQ-A02 | compare 4 materials | 4/12/3 | 4/12/3 | true | public/synthetic | false |
| RFQ-A03 | lowest/second/spread | Q002/Q001/1160 | Q002/Q001/1160 | true | public/synthetic | false |
| RFQ-A14 | CSV export | 4 rows + sha256 | 4 rows/14862e9b3dac | true | public/synthetic | false |
| PS1-QS01 | quickstart golden | 1/1 | 1 | true | synthetic/quickstart | true |

*Filas de aceptación respaldadas por fixtures, no una ejecución de cliente; no se inventó ninguna salida.*

## Configuración

Este plugin **no tiene claves de configuración en el perfil**: `cordis.patch.yml` solo inserta una fila y no define ningún bloque `config`. Todo lo ajustable es un argumento por llamada, más una variable de entorno usada por las pruebas.

| Argumento / variable | Valor por defecto | Significado |
|---|---|---|
| `as_of` | Hoy (UTC) | Fecha de referencia para la caducidad; una cotización caduca solo si `valid_until < as_of`, y una válida ese día no lo está |
| `cost_lines` | Lo aporta quien llama | Línea de coste del material en céntimos CNY por unidad; debe venir de quien llama y nunca se infiere |
| `budgets` | Lo aporta quien llama | Presupuesto del material en céntimos CNY para la cantidad cotizada, usado por la marca de sobrepresupuesto |
| `fx_rates` | `CNY 1.00 / USD 7.20 / EUR 7.80` | Sustituye los tipos marcadores, p. ej. `{ "USD": 7.25 }` (CNY por una unidad extranjera) |
| `filename` | — | Nombre del archivo de `rfq_export`, solo `[A-Za-z0-9._-]`; el directorio es fijo: `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_HOME` | Lo inyecta el host | Raíz de escritura: `$DSH_HOME/dsh-rfq-compare/exports/` |
| `DSH_RFQ_COMPARE_HOME` | Sin definir | Sustituye la raíz de escritura local (pruebas); por defecto es exactamente `$DSH_HOME/dsh-rfq-compare` |

<details>
<summary>Tabla completa de argumentos por herramienta</summary>

| Herramienta | Argumento | Obligatorio | Notas |
|---|---|---|---|
| `rfq_ingest` | `csv_text` | uno de dos | Texto CSV completo; cabecera en «Cabecera del CSV de cotizaciones» |
| `rfq_ingest` | `quotes[]` | uno de dos | Array JSON de cotizaciones con los mismos campos que las columnas |
| `rfq_compare` | `as_of` | no | `YYYY-MM-DD`, por defecto hoy (UTC) |
| `rfq_compare` | `cost_lines[]` | no | Supuestos de línea de coste, céntimos CNY por unidad |
| `rfq_compare` | `budgets[]` | no | Supuestos de presupuesto, céntimos CNY para la cantidad cotizada |
| `rfq_compare` | `fx_rates` | no | Sustituciones de tipo de cambio; una moneda desconocida lanza `E_RFQ_CURRENCY` |
| `rfq_export` | todo lo anterior + `filename` | no | Solo `[A-Za-z0-9._-]`; una ruta que se escapa lanza `E_RFQ_PATH_INVALID` / `E_RFQ_PATH_NOT_ALLOWED` |

</details>

## FAQ

<details>
<summary>¿Por qué céntimos enteros?</summary>

En coma flotante `0.1 + 0.2 !== 0.3`; una comparación de precios tiene que ser exacta al céntimo. `unit_price_cents: 1234` significa 12.34. Si el origen solo tiene unidades mayores, envía `unit_price: 12.34` y se convierte de forma exacta.

</details>

<details>
<summary>¿Los tipos de cambio son en vivo?</summary>

No. `CNY 1.00 / USD 7.20 / EUR 7.80` es un marcador fijo para que la comparación entre monedas sea reproducible. Para trabajo real, pasa el tipo del día en `fx_rates` y anota su fuente; este paquete nunca llama a una API de tipos de cambio.

</details>

<details>
<summary>¿Se guardan las cotizaciones?</summary>

`rfq_ingest` solo actualiza una tabla en memoria del proceso; desaparece al terminar. Solo `rfq_export` escribe el CSV de comparación en `$DSH_HOME/dsh-rfq-compare/exports/`. El archivo de cotizaciones original es de solo lectura; guarda tu propia copia si necesitas las cotizaciones en bruto.

</details>

<details>
<summary>¿Cómo se ordenan varios proveedores para un mismo material?</summary>

Por precio unitario normalizado a CNY ascendente; a igualdad, plazo más corto y luego nombre del proveedor. El mínimo y el segundo mínimo son las dos primeras filas; cada cotización lleva un `rank` que empieza en 1.

</details>

<details>
<summary>¿Una cotización que vence hoy ya está caducada?</summary>

No. La comprobación es `valid_until < as_of`; `valid_until == as_of` sigue siendo válida. `as_of` toma hoy (UTC) por defecto.

</details>

<details>
<summary>¿Modifica mis archivos o sube datos?</summary>

No. Solo lee los archivos de cotizaciones y supuestos que le indiques; solo escribe en `$DSH_HOME/dsh-rfq-compare/exports/`; sin red, sin llamada al modelo y sin subir nada.

</details>

## Permisos y límites de seguridad

- Lectura: el CSV/JSON de cotizaciones que le indiques y, opcionalmente, los supuestos de línea de coste y presupuesto (muestra: `samples/quickstart/input/quotes.csv`, `samples/quickstart/input/assumptions.json`); nada más.
- Escritura: solo `rfq_export` escribe en `$DSH_HOME/dsh-rfq-compare/exports/`; `rfq_ingest` solo actualiza una tabla en memoria.
- Red: no.
- Sistemas externos: ninguno. Sin API de tipos de cambio, sin llamada al modelo, sin subir cotizaciones.

`rfq_ingest` y `rfq_compare` son **R0** (archivos de solo lectura + estado en el proceso); `rfq_export` es **R1** (escritura local bajo `$DSH_HOME/dsh-rfq-compare/exports/`). `DSH_RFQ_COMPARE_HOME` sustituye la raíz de escritura para las pruebas.

- **Entrada de solo lectura**: el archivo de cotizaciones original nunca se reescribe; guarda tu propia copia si necesitas archivarlo.
- **Una sola superficie de escritura**: el único destino es `exports/`, y `safeExportPath` valida los nombres, de modo que las rutas que se escapan se rechazan.
- **Sin red, sin llamada al modelo, sin subidas**: no se llama a ninguna API de tipos y no se le pide a un modelo que invente un precio.
- **Nada falla en silencio**: toda ruta de error lleva un código `E_RFQ_*` estable y un siguiente paso en lenguaje llano.

## Limitaciones conocidas

- Solo comparación a nivel de cotización: sin homologación de proveedores, puntuación, recomendación de adjudicación, contrato ni cumplimiento de licitación.
- Solo tipo de cambio marcador; sin flete, aranceles, impuestos, condiciones de pago, MOQ ni precios escalonados. Las conclusiones entre monedas son una primera pasada.
- Sin conversión de unidades (piezas/cajas/kg); todas las cotizaciones de un material deben usar la misma unidad de medida.
- Las líneas de coste y los presupuestos deben venir de quien llama; no se infiere ni se adivina nada.
- Las cotizaciones solo viven en memoria; vuelve a ejecutar `rfq_ingest` tras un reinicio.
- El CSV exportado aplica comillas RFC 4180 y neutraliza prefijos de fórmula de Excel con un `'` inicial (los números simples permanecen numéricos).
- Solo archivos locales; sin red, sin llamada al modelo, sin subidas.
- Solo muestras públicas/sintéticas; alpha/partial, not counted, no GA.

## Compatibilidad

| Superficie | Estado |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| Plataformas | Todas; solo archivos locales |
| Datos | Sin red, sin llamada al modelo, sin subidas |
| Dependencias en runtime | Ninguna; usa `@deepseek-ai/dsh-tools` / `@deepseek-ai/cordis` que aporta el host |

## Solución de problemas

Códigos estables: `E_RFQ_EMPTY`, `E_RFQ_QTY`, `E_RFQ_CURRENCY`, `E_RFQ_PRICE`, `E_RFQ_DATE`, `E_RFQ_CSV`, `E_RFQ_PATH_INVALID`. La tabla de síntoma/causa/acción está en [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## Ecosistema y calidad

- [Página del plugin en dshfind](https://dshfind.com/plugins/PerryLink/dsh-rfq-compare) (instalaciones y ranking)
- [Página del paquete en npm](https://www.npmjs.com/package/dsh-rfq-compare) (versiones publicadas y descargas)
- [Workflow de CI](https://github.com/PerryLink/dsh-rfq-compare/actions/workflows/ci.yml) (build / lint / typecheck / test / gate en cada push)
- [Índice de dominio](https://perrylink.github.io/dsh-plugins/) (plugins de compras y cadena de suministro de PerryLink)
- [Base de conocimiento del ecosistema](https://perrylink.github.io/dsh-plugin-guide/) — datos medidos, no marketing: guía de desarrollo de plugins · datos de selección · criterios de mantenimiento

## Desarrollo

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck
node --test test/*.test.mjs
node scripts/gate.mjs
```

Versión actual `0.2.13` · 37 pruebas (`node --test test/*.test.mjs`). La puerta de release es `pnpm gate`: primero metadatos y comprobaciones de README (`scripts/lint.mjs`), después aceptación (`scripts/acceptance.mjs`) y por último cada fila de `ACCEPTANCE.csv` debe tener `pass=true`.

El hero del README es ahora una **captura real de la tarjeta de resultado de la herramienta**, `docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png`: la salida real de la herramienta sobre la muestra incluida en `samples/quickstart` se convirtió con `make-session.mjs` en una sesión fixture v4 validada por el host, la renderizó la interfaz web de DSH v0.3.0-rc.1 en un `DSH_HOME` aislado y se capturó con Playwright (2026-12-13; tubería de captura: [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)). Los banners hero antiguos generados, el diagrama de flujo y las imágenes de demostración permanecen en `docs/assets/` para enlaces externos.

Las imágenes del README se generan de forma programática con [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (hero con Pillow + SVG escrito a mano): escribe `dsh-rfq-compare-hero-{zh,en}-{light,dark}.webp` y `dsh-rfq-compare-flow-v5-{light,dark}.svg`, y se puede volver a ejecutar; este repo no tiene datos de benchmark, así que no se produce el gráfico de datos medidos.

Topics: `deepseek-harness`, `dsh`, `dsh-plugin`, `rfq`, `quote`, `procurement`, `compare`, `csv`, `perrylink`

## Proyectos relacionados

- [dsh-pim-lint](https://github.com/PerryLink/dsh-pim-lint) — comprobaciones de datos maestros de material
- [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) — conciliación a tres bandas factura/pedido/recepción
- Pack de compras (`dsh-procurement-pack`, repositorio hermano) — comparación de RFQ → PIM lint → conciliación a tres bandas
- [Índice de dominio](https://perrylink.github.io/dsh-plugins/)

## Familia y agradecimientos

Este proyecto forma parte de la familia de plugins de DeepSeek Harness de [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Si te resulta útil, **una estrella ayuda a que la siguiente persona lo encuentre** — no desbloquea ninguna función.

- [@PerryLink](https://github.com/PerryLink) — creador y mantenedor: el núcleo de comparación, los importes en céntimos enteros y el tipo de cambio marcador, las tres reglas de anomalía, la muestra de aceptación y la documentación en cinco idiomas.

<details>
<summary>Desplegar todos los plugins</summary>

| Plugin | Estado |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver el README del repositorio |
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
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver el README del repo |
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
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver el README del repositorio |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver el README del repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver el README del repositorio |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licencia

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-rfq-compare contributors

Ver también `NOTICE` y `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Plugin de la comunidad, sin relación con DeepSeek.</sub></p>
