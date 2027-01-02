---
title: "레지스트리 기반 문서 거버넌스 아키텍처"
version: "1.4.3"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0003"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# 레지스트리 기반 문서 거버넌스 아키텍처

## 문서 개요

### 목적과 독자

이 기술서는 `docs/`, `.agents/`, 공급자 루트 전반에서 거버넌스 Markdown 및 메타데이터 계약이 어떻게 정의·검증·색인·상태 전이·은퇴되는지를 설명합니다. 거버넌스 문서를 작성하거나 감사하는 유지보수자, `doc-governor`, `architect`, 에이전트를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 `T`(Document Form) 계층과 `scripts/validation/`, `scripts/lib/docs/` 검증 파이프라인의 구조 관점을 소유합니다. 작성 및 식별자 정책 규칙은 [문서 거버넌스 정책](../../03.process/0003-documentation.md)에, 수명주기 상태 전이 규칙은 [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md)에 유지합니다. `content/` 아래 게시된 블로그 글은 Stage 99 레지스트리가 아니라 `config/schemas/`와 `config/taxonomy/`를 따릅니다.

## 내용 계약

### 입력과 전제

- Stage 99 템플릿, JSON 스키마, 기계 판독 프로필 정의는 [Stage 99 템플릿 안내](../../../99.templates/README.md)를 통해 진입합니다.
- 프로세스와 수명주기 규칙은 [워크스페이스 SDLC 정책](../../03.process/0001-sdlc.md), [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md), [문서 거버넌스 정책](../../03.process/0003-documentation.md)이 소유합니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자       | 주요 관심사                                                                           | 거버넌스 표면                                                                                              |
| :--------------- | :------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------- |
| `doc-governor`   | 깨진 링크 0건, 프로필당 단일 현행 형식, 스키마 검증된 템플릿 갱신, 정확한 색인·개정일 | Stage 99 Registry, `docs/99.templates/`, `scripts/validation/*.mjs`, `scripts/lib/docs/`, 단계 `README.md` |
| 작성자 및 기획자 | 명확한 템플릿, 모호하지 않은 배치, 중복 소유자 및 낡은 아카이브 폴더 부재             | `docs/99.templates/02.templates/`, `WS-PRC-0002`, `WS-PRC-0003`                                            |
| 리뷰어 및 CI     | 수명주기 그래프, Task 파생 실행 진실, 커밋 출처의 자동 강제                           | `.husky/pre-commit`, `ci.yml` `documents` 잡, 범위 감사                                                    |

#### 제어 평면 및 시스템 경계

Stage 99는 **선언적 형식 원본**(JSON 스키마, Registry 프로필, 템플릿)과 **실행 가능한 검증기**(`scripts/validation/`, `scripts/lib/docs/`)를 분리합니다. 모든 거버넌스 문서는 경로 정규식으로 정확히 하나의 Registry 프로필에 매칭되고, 4부 공통 외피(`문서 개요`, `내용 계약`, `적용과 확인`, `관계와 출처`)를 상속하며, `내용 계약 / 본문과 규칙` 아래에 역할별 하위 섹션을 배치합니다.

핵심 경계:

- **영속 단계 vs 임시 단계**: Stage 00(`WS-*`), Stage 01(`REQ-*`), Stage 05(`GDE/POL/RUN/inc-*`), Stage 99는 영속 단계입니다. 아직 구현되지 않은 설계를 포함하는 Stage 03(`SPEC-*`)은 임시 단계이며, 영속 문서는 `validate-cross-links.mjs` 강제 하에 Stage 03의 단계 루트(`README.md` 또는 `AGENTS.md`)로만 앵커 없이 링크할 수 있습니다.
- **기계 소비자 링크 가드**: 기계 판독 Registry JSON에 대한 직접 링크는 등록된 소비자로 제한되며, 사람과 아키텍처 문서는 [Stage 99 템플릿 안내](../../../99.templates/README.md)를 경유합니다.
- **콘텐츠 계약 경계**: `content/**`는 Stage 99 대상에서 제외되며 오직 `config/schemas/*.schema.json`과 `config/taxonomy/*.json`으로 검증합니다.

#### 구성 요소와 인터페이스

| 구성 요소                                               | 책임                                                                                          | 주요 소비자 / 단계                   |
| :------------------------------------------------------ | :-------------------------------------------------------------------------------------------- | :----------------------------------- |
| `docs/99.templates/01.contracts/`                       | Registry, 프로필 정책, 프런트매터, 공통 문서 계약, 소유권 검증용 JSON Schema                  | Registry 검증 및 단위 테스트         |
| `docs/99.templates/02.templates/`                       | 프로필별 정본 템플릿(`00.workspace`, `01.requirements`, `03.specs`, `05.operations`, `90–94`) | 문서 작성자 및 프로필 검증           |
| `scripts/validation/validate-document-profiles.mjs`     | 경로 매칭, 프런트매터 키 순서·타입, 순번 일치, 필수 섹션, 작성 언어 강제                      | Pre-commit / 수동 / CI `documents`   |
| `scripts/validation/validate-cross-links.mjs`           | 상대 링크, 앵커, 임시 단계 링크 제한, 기계 소비자 규칙 검증                                   | 수동 / CI `documents`                |
| `scripts/validation/validate-document-index-parity.mjs` | 5개 디렉터리 패밀리에서 단계 `README.md` 표와 실제 프런트매터 ID·상태 일치 검사               | 수동 / CI `documents`                |
| `scripts/validation/audit-package-coherence.mjs`        | Spec/Plan/Task 추적성, 기준 매핑, 승격 영수증, Task 파생 상태 강제                            | 수동 / CI `documents`                |
| `scripts/validation/audit-lifecycle-transitions.mjs`    | 진입 상태, 전이 그래프, 예측 불변성, 커밋 종속 증거 검사(`--staged` / `--range`)              | `.husky/pre-commit` / CI `documents` |
| `scripts/validation/audit-metadata-revision.mjs`        | `updated` 날짜 최신성, semver 단조 증가(`--staged`), 180일 운영 문서 경과 점검                | `.husky/pre-commit` / 수동 보고      |

#### 실행·수명주기 관점

1. **생성(Creation)**: 작성자는 기존 의미 소유자를 먼저 찾거나 유일한 Registry 프로필을 해석하고, 미사용 다음 순번(`max(active, retired) + 1`)을 배정한 뒤 선언된 `lifecycle.entry` 상태(예: `WS-AD`, `WS-ADR`은 `draft`)로 시작합니다.
2. **유지보수(Maintenance)**: `approved`/`active` 문서의 의미 변경은 `in-review`를 거치며 같은 변경에서 `version`, `updated`, 영향받는 `README.md` 색인을 함께 갱신합니다. 비교 검토를 통과해 [아키텍처 승격](../../03.process/0002-document-lifecycle.md#architecture-promotion)을 받은 기준선 기술서는 현행 상태를 유지합니다.
3. **패키지 실행 진실(Package execution truth)**: Stage 03 내부에서는 오직 Task만 실행 상태와 검증 증거 행을 작성하며, Spec과 Plan은 승인과 작업 단위만 작성합니다. 패키지 진행률은 `audit-package-coherence.mjs`가 동적으로 파생하며 역기록하지 않습니다.
4. **은퇴(Retirement)**: 아카이브 단계는 두지 않습니다. 종료된 문서나 Spec 패키지를 삭제하기 전에 모든 지속적 의미를 현행 소유자로 옮기고, 소비자를 재연결하며, 단계 `README.md`의 `Retired Documents` 표에 행을 기록한 뒤 본문을 삭제해 Git 이력에만 출처를 보존합니다.

검증기는 문서가 올바른 형식을 갖추었는지만 확인하며, 문서를 발효시키는 사람 승인을 대신하지 않습니다. 문서는 완료·대체·불필요 상태가 되었을 때 은퇴하며 본문 삭제는 가장 마지막 단계에 수행합니다.

<!-- DIAGRAM:START id="document-lifecycle" type="process"
mermaid:
flowchart LR
  form["Profile and template<br/>Stage 99"] ==> draft["New document<br/>entry state"]
  draft ==> checks["Document checks<br/>profile, links, state"]
  checks -.->|FAIL| draft
  checks ==> force["In force<br/>active or approved"]
  force ==>|RETIRED| promote["Move the meaning<br/>to its current owner"]
  promote ==> row["Record a row<br/>Retired Documents"]
  row ==> remove["Delete the body<br/>Git keeps the history"]
-->

![A document starts from a profile and template, passes the document checks and comes into force; when it retires its meaning moves to the current owner, a row records it and the body is deleted](../03.diagrams/document-lifecycle.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `WS-PRC-0002`, `WS-PRC-0003`, `scripts/validation/validate-document-profiles.mjs`, `scripts/validation/audit-lifecycle-transitions.mjs`와 대조 확인했습니다.

#### 품질 속성 및 제약

- **단일 현행 형식**: Stage 01과 Stage 03은 현행 Registry 형식만 따르며, 이미 커밋된 증거 행을 새 형식에 맞추려고 소급 수정하지 않습니다.
- **식별자 불변성**: 활성 문서나 `Retired Documents` 행이 보유한 순번은 재사용하지 않으며, `artifact_id`는 파일명 순번과 일치(`path_ordinal_parity: true`)해야 합니다.
- **결정론적 언어 정책**: `scripts/lib/docs/document-language.mjs`는 문자 비율 추정이 아니라 경로·프로필 정체성으로 독자 언어를 판정합니다(모든 `README.md`와 `docs/00.workspace/` 정책을 포함한 사람 대상 `docs/` 문서는 한국어; Stage 03 Task, `AGENTS.md`/`CLAUDE.md`, `.agents/` 런타임 표면은 영어).
- **감사와 게이트 분리**: 수명주기와 개정 감사는 전체 이력 보고 모드(exit 0)와 `--staged`/`--range` 차단 게이트를 분리해 과거 이력의 드리프트가 무관한 새 커밋을 영구 차단하지 않도록 합니다.

## 적용과 확인

### 적용 방법

새 문서 프로필을 도입하거나 Registry 계약을 수정하거나 단계 색인을 추가하거나 `DCP_*` 검증기 오류를 진단할 때 이 아키텍처를 참고합니다. Registry 계약, 검증기, 단위 테스트는 항상 하나의 일관된 변경으로 함께 갱신합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/audit-metadata-revision.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [문서 거버넌스 정책](../../03.process/0003-documentation.md) — 단계 소유권, 식별자, 언어, 링크 분류 소유.
- `requires`: [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md) — 생성, 유지보수, 완료, 은퇴 절차 소유.
- `requires`: [Stage 99 템플릿 안내](../../../99.templates/README.md) — Registry 프로필, 스키마, 템플릿 진입점.
- `designs`: [아카이브 없는 단일 형식 레지스트리 문서 거버넌스 결정](../02.decisions/0002-registry-enforced-governance-without-archive.md) — 단일 형식 및 Git 이력 전용 은퇴 선택 근거 기록.
- `related`: [워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처](0001-workspace-control-plane.md) — 6계층 모델 내 `T` 계층 위치.
- `related`: [검증 Runbook](../../04.quality/0001-validation.md) — 문서 검증기 로컬 명령어 목록.

### 외부 근거

- [arc42](https://arc42.org/), [C4](https://c4model.com/), [ADR](https://adr.github.io/), [Diátaxis](https://diataxis.fr/) — `WS-PRC-0003`이 참고하는 문서 역할·관점 모델이며 강제 권한을 부여하지 않습니다.
