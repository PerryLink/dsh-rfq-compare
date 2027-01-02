# dsh-rfq-compare

[Apache-2.0](LICENSE) · DSH Plugin

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Keine Laufzeitabhängigkeiten, ganzzahlige Cent-Arithmetik, keine Netzwerkaufrufe
<!-- /automd:compat -->

![dsh-rfq-compare Tool-Ergebniskarte](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## Überblick

`dsh-rfq-compare` ist ein lokales Plugin für den Vergleich von Lieferantenangeboten (RFQ) in DeepSeek Harness. Es importiert CSV- oder JSON-Angebote mehrerer Anbieter, rechnet Preise in ganzzahlige CNY-Cent um, rankt das niedrigste und zweitniedrigste Gebot samt Preisspanne und Lieferzeit pro Material, markiert Angebote unter Einstandspreis, über Budget oder abgelaufen ohne automatischen Ausschluss und exportiert eine Vergleichs-CSV mit SHA-256-Prüfsumme.

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. Minimalkonfiguration (`cordis.patch.yml`, keine Plugin-Schlüssel erforderlich):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. Mit dem mitgelieferten Beispiel prüfen:

```sh
node samples/quickstart/run.mjs --check
```

Deinstallation über `dsh plugin --profile web remove dsh-rfq-compare`.

**Beispiel-Prompt für den ersten Start:** *„Vergleiche die mitgelieferten RFQ-Angebote mit `rfq_compare` nach CNY-äquivalentem Stückpreis und zeige niedrigstes Gebot, Preisspanne und Lieferzeiten.“*

## Kernfunktionen

- **Ranking pro Material**: `rfq_compare` sortiert nach CNY-äquivalentem Stückpreis (kürzeste Lieferzeit bei Gleichstand) und liefert niedrigstes, zweitniedrigstes Gebot, Preisspanne (Cent und Basispunkte), Lieferzeitbereich, Anbieteranzahl und `rank`.
- **Cent-Arithmetik & überschreibbare Wechselkurse**: Alle Beträge werden in ganzzahligen Cent berechnet (`unit_price_cents` oder `unit_price` mit 2 Dezimalstellen). Mitgelieferte Platzhalterkurse (`CNY 1.00 / USD 7.20 / EUR 7.80`) lassen sich über `fx_rates` überschreiben.
- **Drei nicht-destruktive Auffälligkeits-Flags**: Markiert `below_cost`, `over_budget` und `expired` gegen `cost_lines`, `budgets` und `as_of` (Standard heute UTC) und behält alle Angebote für die manuelle Prüfung im Ranking.
- **Verifizierbarer CSV-Export**: `rfq_export` schreibt eine Zeile pro Material als RFC-4180-CSV (mit Excel-Formel-Neutralisierung) nach `$DSH_HOME/dsh-rfq-compare/exports/` und gibt Pfad, `sha256`, Zeilenanzahl und Bytes zurück.

## Funktionsweise

![dsh-rfq-compare Ablaufdiagramm](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

`rfq_ingest` validiert CSV- oder JSON-Angebote im Arbeitsspeicher (ersetzt doppelte `supplier + material`-Paare und vergibt `Q001`…); `rfq_compare` konvertiert Beträge in CNY-Cent und erstellt Ranking sowie Auffälligkeitsmatrix; `rfq_export` speichert die Vergleichstabelle über `safeExportPath`.

![dsh-rfq-compare Schnellstart-Ausgabe](docs/assets/quickstart.png)

## Befehle, Tools und UI

Reines Host-Tool-Plugin ohne Slash-Befehle, Web-Routen oder Client-UI-Slots. Es registriert 3 Tools:

| Tool | Risikostufe | Beschreibung |
|---|---|---|
| `rfq_ingest` | R0 schreibgeschützt | Lädt CSV-/JSON-Angebote in den Speicher, validiert Felder und vergibt `quote_id` |
| `rfq_compare` | R0 schreibgeschützt | Vergleicht Angebote pro Material mit Preisspannen, Lieferzeiten und Flags |
| `rfq_export` | R1 lokales Schreiben | Exportiert die Vergleichs-CSV nach `$DSH_HOME/dsh-rfq-compare/exports/` samt `sha256` |

Vollständige Parameter, CSV-Spalten und Fehlercodes stehen in [docs/configuration.md](docs/configuration.md).

## Konfiguration

Keine Schemastery-Konfigurationsschlüssel erforderlich. Übergeben Sie `as_of`, `cost_lines`, `budgets`, `fx_rates` und `filename` pro Tool-Aufruf; in Tests lässt sich das Export-Verzeichnis über `DSH_RFQ_COMPARE_HOME` überschreiben. Details in [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen und bekannte Einschränkungen

- **Offline & ohne Abhängigkeiten**: Keine Laufzeitabhängigkeiten, kein Live-FX-Abruf, keine LLM-Aufrufe, keine Uploads. Quelldateien bleiben schreibgeschützt; nur `rfq_export` schreibt in `exports/`.
- **Kaufmännischer Umfang**: Vergleicht nur Angebotspreise — ohne Fracht, Zölle, Steuern, Zahlungsziele, MOQ, Staffelpreise oder Einheitenumrechnungen.
- **Manuelle Prüfung erforderlich**: Eingebaute Kurse sind statische Platzhalter; geben Sie für reale Vergaben `fx_rates`, `cost_lines` und `budgets` explizit an.

## Kompatibilität

| Bereich | Anforderung |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| Laufzeitabhängigkeiten | Keine (null Abhängigkeiten) |
| Plattform | Jede DSH-Umgebung (reines ESM) |

## Erweiterungen und fortgeschrittene Nutzung

- **Reproduzierbare historische Vergleiche**: Übergeben Sie `fx_rates` (z. B. `{ "USD": 7.25, "EUR": 7.85 }`) und `as_of` (z. B. `"2026-11-02"`) gemeinsam.
- **Beschaffungs-Pipeline**: Kombinierbar mit Plugins für 3-Wege-Rechnungsprüfung und Tabellenimport.

## FAQ

**Gilt ein am Stichtag `as_of` ablaufendes Angebot als abgelaufen?**
Nein. Geprüft wird `valid_until < as_of`, sodass Angebote mit Gültigkeit am Stichtag aktiv bleiben.

**Werden Wechselkurse live abgerufen?**
Nein. Die Standardwerte (`CNY 1.00 / USD 7.20 / EUR 7.80`) sind deterministische Offline-Platzhalter; aktuelle Kurse über `fx_rates` übergeben.

**Was passiert beim erneuten Import desselben Lieferanten und Materials?**
`rfq_ingest` ersetzt den vorherigen Eintrag für das Paar `supplier + material`, ohne Duplikate anzulegen.

## Ökosystem und Interoperabilität

- Nutzt den Namespace `rfq_*` und ergänzt `dsh-ap-three-way` sowie `dsh-table-ingest`.
- Den vollständigen PerryLink-DSH-Katalog finden Sie in [docs/family.md](docs/family.md).

## Entwicklung und Lizenz

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` führt `lint`, `typecheck`, `test`, `check:readmes` und `gate` aus. Lizenziert unter [Apache License 2.0](LICENSE) (siehe auch `NOTICE` und `THIRD-PARTY-NOTICES`). Community-Plugin, nicht mit DeepSeek verbunden.

<!-- automd:footer -->
<!-- /automd:footer -->
