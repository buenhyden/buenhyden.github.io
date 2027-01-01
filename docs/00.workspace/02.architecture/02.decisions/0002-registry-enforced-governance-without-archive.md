---
title: "아카이브 없는 단일 형식 레지스트리 문서 거버넌스 결정"
version: "1.1.2"
type: "governance/workspace-architecture-decision"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-ADR-0002"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# 아카이브 없는 단일 형식 레지스트리 문서 거버넌스 결정

## 문서 개요

### 목적과 독자

이 결정 기록은 `docs/`, `.agents/`, 공급자 루트 아래 거버넌스 문서가 Stage 99 레지스트리가 정의한 단일 기계 강제 현행 형식을 따르고, Spec 패키지 실행 상태를 오직 Task에서 파생하며, 별도 아카이브 디렉터리를 두는 대신 단계 내 `Retired Documents` 표와 본문 삭제로 은퇴를 처리하는 이유를 기록합니다. 유지보수자, `doc-governor`, `architect`가 읽습니다.

### 책임과 적용 범위

이 결정은 Stage 00, 01, 02(은퇴), 03, 05, 90, 99 전반의 문서 계약 모델을 규율합니다. `content/` 아래 게시된 블로그 콘텐츠는 대상에서 제외되며 `config/schemas/`와 `config/taxonomy/`가 규율합니다.

## 내용 계약

### 입력과 전제

- 단계 소유권과 식별자 규칙은 [문서 거버넌스 정책](../../03.process/0003-documentation.md)에 있습니다.
- 수명주기 상태 머신과 은퇴 절차는 [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md)에 있습니다.

### 본문과 규칙

#### 현재 맥락과 결정 동인

장기 운영되는 거버넌스 저장소에서는 세 가지 실패 양상이 반복됩니다:

- **형식 파편화**: 오래된 문서가 구 제목과 메타데이터 키를 유지해 독자와 스크립트가 여러 구버전 형식을 동시에 지원해야 합니다.
- **상태 드리프트**: Spec/Plan 요약과 Task 실행 표가 서로 다른 진행 상태를 보고합니다.
- **아카이브 확산**: 전용 `98.archive/` 폴더에 깨진 링크와 중복 검색 결과가 쌓이고, 에이전트가 은퇴한 Spec을 현행 규칙으로 오인해 인용합니다.

#### 검토한 대안

1. **기계 강제 없는 일반 템플릿 + `98.archive/` 폴더**: Markdown 템플릿과 수동 리뷰에 의존하고 완료된 Spec을 아카이브 폴더로 옮깁니다. 수동 검토는 프런트매터·링크 드리프트를 놓치고 아카이브 파일이 잘못된 권한으로 검색과 에이전트 문맥을 오염시키므로 기각했습니다.
2. **다중 버전 형식 호환**: Stage 01–03 내부에 구 스키마 버전의 영구 공존을 허용합니다. 모든 검증기와 에이전트가 과거 스키마 버전별 분기 로직을 유지해야 하므로 기각했습니다.
3. **레지스트리 강제 단일 현행 형식 + Task 단독 실행 진실 + Git 이력 전용 은퇴(채택)**: Stage 99를 프로필·제목·언어·수명주기 그래프의 유일한 기계 원본으로 삼고, 패키지 실행 진행률은 Task에서만 파생하며, 지속적 의미 승격과 단계 `README.md`의 `Retired Documents` 기록을 마친 뒤 은퇴 본문을 삭제합니다.

#### 선택된 결정과 이유

**대안 3**을 채택합니다: Stage 99 검증기(`validate-document-profiles.mjs`, `validate-cross-links.mjs`, `validate-document-index-parity.mjs`, `audit-package-coherence.mjs`, `audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs`)로 단일 현행 형식을 강제하고 아카이브 단계를 두지 않습니다.

채택 사유:

- **낡은 권한 혼동 0건**: 활성 디렉터리에는 유효한 현행 문서만 남고, 은퇴 산출물은 `Retired Documents`에 ID와 현행 소유자로 기록되며 Git 이력이 출처를 보존합니다.
- **단일 실행 원본**: Spec 패키지 진행률을 Task에서 파생해 수동 상태 동기화 버그를 없앱니다.
- **실행 가능한 게이트**: 수명주기·개정 감사를 `--staged`와 `--range` 모드로 실행해 과거 커밋 때문에 빌드가 영구 실패하지 않으면서 신규 위반만 차단합니다.

#### 긍정적·부정적 영향 및 후속 조치

**긍정적 영향**:

- 에이전트와 사람이 예측 가능한 4부 공통 외피와 검증된 교차 링크를 갖춘 작고 깨끗한 코퍼스만 읽습니다.
- 임시 단계(02/03)나 은퇴 문서를 가리키는 깨진 링크가 병합 전에 자동 차단됩니다.

**부정적 영향 및 트레이드오프**:

- 작성자는 프로필 진입 상태(`WS-AD`, `WS-ADR`은 `draft`)를 지키고, 내용 수정마다 `version`과 `updated`를 올리며, 단계 `README.md` 색인을 원자적으로 갱신해야 합니다.
- 형식 업그레이드 시 현행 소비자와 검증기를 같은 변경에서 함께 이전해야 합니다(이미 커밋된 증거 행은 건드리지 않음).

**후속 조치**:

- `.husky/pre-commit`(staged 수명주기·개정 감사)과 `ci.yml` `documents` 잡(프로필, 교차 링크, 5종 색인 일치, 일관성, 에이전트 가져오기, 수명주기 범위 감사)에서 문서 검증기 실행을 유지합니다.

## 적용과 확인

### 적용 방법

신규 거버넌스 문서는 Stage 99 템플릿으로 작성하고 커밋 전 로컬에서 검증하며, 완료된 패키지는 [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md#retirement)의 5단계 절차로만 은퇴합니다.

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

- `designs`: [레지스트리 기반 문서 거버넌스 아키텍처](../01.descriptions/0003-document-governance-and-registry.md) — Stage 99와 검증기 구성 요소 토폴로지 설명.
- `requires`: [문서 수명주기 정책](../../03.process/0002-document-lifecycle.md) — 생성, 상태 전이, 은퇴 절차 소유.
- `requires`: [문서 거버넌스 정책](../../03.process/0003-documentation.md) — 단계 소유권, 식별자, 언어, 링크 규칙 소유.
- `requires`: [Stage 99 템플릿 안내](../../../99.templates/README.md) — Registry 프로필, 스키마, 템플릿 진입점.

### 외부 근거

이 거버넌스 모델을 강제하는 외부 표준은 없으며, `scripts/validation/*.mjs`와 Stage 99 JSON 스키마로 강제합니다.
