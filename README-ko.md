# dsh-rfq-compare

[Apache-2.0](LICENSE) · DSH Plugin

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 런타임 의존성 없음, 정수 센트 연산, 네트워크 호출 없음
<!-- /automd:compat -->

![dsh-rfq-compare 도구 결과 카드](docs/assets/dsh-rfq-compare-tool-card-2026-12-13.png)

## 개요

`dsh-rfq-compare`는 DeepSeek Harness용 로컬 공급업체 견적 비교(RFQ) 플러그인입니다. 여러 공급업체의 CSV 또는 JSON 견적을 불러와 CNY 정수 센트로 환산하고, 자재별로 최저가와 차순위 가격, 가격 차이와 납기 범위를 순위화합니다. 원가 미달, 예산 초과, 만료된 견적을 자동 제외하지 않고 표시하며 SHA-256 체크섬이 포함된 비교 CSV를 내보냅니다.

## 빠른 시작

1. 플러그인 설치:

```sh
dsh plugin --profile web add dsh-rfq-compare
```

2. 최소 설정(`cordis.patch.yml`, 플러그인 설정 키 불필요):

```yaml
- insert:
    - id: dsh-rfq-compare
      name: dsh-rfq-compare
```

3. 내장 샘플로 검증:

```sh
node samples/quickstart/run.mjs --check
```

제거 명령: `dsh plugin --profile web remove dsh-rfq-compare`.

**첫 대화 프롬프트 예시:** "`rfq_compare`로 내장된 다중 공급업체 RFQ 견적을 CNY 환산 단가로 비교하고 최저가, 가격 차이, 납기를 보여줘."

## 핵심 기능

- **자재별 견적 순위화**: `rfq_compare`는 CNY 환산 단가순(동가 시 단기 납기 우선)으로 정렬하여 최저가, 차순위 가격, 가격 차이(센트 및 bps), 납기 범위, 공급업체 수, `rank`를 보고합니다.
- **정수 센트 연산 및 환율 재정의**: 모든 금액을 정수 센트로 계산(`unit_price_cents` 또는 소수 2자리 `unit_price` 허용)하며, 기본 오프라인 자리 표시자 환율(`CNY 1.00 / USD 7.20 / EUR 7.80`)은 `fx_rates`로 재정의할 수 있습니다.
- **3가지 비파괴 이상 플래그**: 사용자 지정 `cost_lines`, `budgets`, `as_of`(기본 오늘 UTC) 기준으로 `below_cost`, `over_budget`, `expired`를 표시하되 사람 검토를 위해 모든 견적을 순위에 유지합니다.
- **검증 가능한 CSV 내보내기**: `rfq_export`는 RFC 4180 CSV(Excel 수식 무해화 적용)로 자재당 1행을 `$DSH_HOME/dsh-rfq-compare/exports/`에 기록하고 경로, `sha256`, 행 수, 바이트 수를 반환합니다.

## 작동 방식

![dsh-rfq-compare 워크플로 다이어그램](docs/assets/dsh-rfq-compare-flow-v5-light.svg)

`rfq_ingest`가 CSV 또는 JSON 견적을 검증해 프로세스 메모리에 저장하고(중복 `supplier + material`은 교체하고 `Q001`… 부여), `rfq_compare`가 CNY 센트 환산과 순위·이상 매트릭스를 생성하며, `rfq_export`가 `safeExportPath`를 통해 비교 CSV를 저장합니다.

![dsh-rfq-compare 빠른 시작 출력](docs/assets/quickstart.png)

## 명령어, 도구 및 UI

슬래시 명령, 웹 라우트, 클라이언트 UI 슬롯이 없는 호스트 전용 도구 플러그인으로 3개의 도구를 등록합니다:

| 도구 | 위험 수준 | 설명 |
|---|---|---|
| `rfq_ingest` | R0 읽기 전용 | CSV 또는 JSON 견적을 메모리에 적재하고 필드 검증 및 `quote_id` 부여 |
| `rfq_compare` | R0 읽기 전용 | 자재별로 가격 차이, 납기, 이상 플래그와 함께 견적 비교 |
| `rfq_export` | R1 로컬 쓰기 | 자재별 비교 CSV를 `$DSH_HOME/dsh-rfq-compare/exports/`에 내보내고 `sha256` 반환 |

상세 인자, CSV 헤더 및 오류 코드는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 설정

Schemastery 설정 키는 필요하지 않습니다. `as_of`, `cost_lines`, `budgets`, `fx_rates`, `filename`은 도구 호출 시 전달하며, 테스트에서는 `DSH_RFQ_COMPARE_HOME`으로 내보내기 루트를 재정의할 수 있습니다. 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 보안 경계, 권한 및 알려진 제한 사항

- **오프라인 및 무의존성**: 런타임 의존성 없음, 실시간 환율 조회 없음, LLM 호출 없음, 업로드 없음. 원본 파일은 읽기 전용으로 유지되며 메모리 견적은 종료 시 삭제됩니다. 쓰기는 `rfq_export`의 `exports/`로만 제한됩니다.
- **비교 범위**: 단가만 비교하며 운임, 관세, 세금, 결제 조건, MOQ, 구간 가격, 단위 환산은 제외됩니다.
- **사람 검토 필요**: 내장 환율은 정적 자리 표시자이므로 실제 구매 검토 시 `fx_rates`, `cost_lines`, `budgets`를 명시적으로 전달하세요.

## 호환성

| 항목 | 요구 사항 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` |
| Node.js | `^24.22.3 || >=26.13.1` |
| 런타임 의존성 | 없음(제로 의존성) |
| 플랫폼 | DSH가 실행되는 모든 환경(순수 ESM) |

## 확장 및 고급 사용법

- **재현 가능한 과거 시점 비교**: `fx_rates`(예: `{ "USD": 7.25, "EUR": 7.85 }`)와 `as_of`(예: `"2026-11-02"`)를 함께 전달합니다.
- **조달 파이프라인 연계**: 매입채무 3자 대사 및 테이블 수집 플러그인과 결합해 견적 비교부터 송장 대사까지 연결할 수 있습니다.

## FAQ

**`as_of` 당일 만료되는 견적은 만료로 처리되나요?**
아니요. `valid_until < as_of`로 검사하므로 당일 유효 견적은 활성 상태로 유지됩니다.

**환율을 실시간으로 가져오나요?**
아니요. 기본값(`CNY 1.00 / USD 7.20 / EUR 7.80`)은 결정적 오프라인 자리 표시자입니다. 최신 환율은 `fx_rates`로 전달하세요.

**동일 공급업체와 자재의 견적을 다시 적재하면 어떻게 되나요?**
`rfq_ingest`는 중복 항목을 만들지 않고 기존 `supplier + material` 항목을 덮어씁니다.

## 생태계 및 상호 운용성

- `rfq_*` 도구 네임스페이스를 사용하며 `dsh-ap-three-way`, `dsh-table-ingest`와 함께 활용할 수 있습니다.
- 전체 PerryLink DSH 플러그인 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check`는 `lint`, `typecheck`, `test`, `check:readmes`, `gate`를 실행합니다. [Apache License 2.0](LICENSE) 라이선스가 적용됩니다(`NOTICE`, `THIRD-PARTY-NOTICES` 참고). 커뮤니티 플러그인이며 DeepSeek와 공식 제휴 관계가 없습니다.

<!-- automd:footer -->
<!-- /automd:footer -->
