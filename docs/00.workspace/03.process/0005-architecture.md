---
title: "에이전트 거버넌스 아키텍처 정책"
version: "2.4.1"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
artifact_id: "WS-PRC-0005"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# 에이전트 거버넌스 아키텍처 정책

## 문서 개요

### 목적과 독자

이 저장소는 하나의 공급자 중립 거버넌스 코어와 얇은 런타임 어댑터, 실행 가능한 검증기로 구성됩니다. 공통 거버넌스, 공급자 어댑터, 레지스트리, 또는 아키텍처 결정을 변경하는 유지보수자, 아키텍트, 에이전트를 대상으로 합니다.

### 책임과 적용 범위

`docs/00.workspace/`, `.agents/`, 공급자 루트(`.claude/`, `.codex/` 및 `.agents/` 하위 Antigravity 투영), 그리고 검증 스크립트 사이의 권한 사슬, 정본 경계, 설계 원칙, ADR 판단 기준을 정의합니다. 공급자 매니페스트와 Hook 바인딩 본문은 `.agents/`와 각 공급자 루트가 소유합니다.

## 내용 계약

### 입력과 전제

- Stage 00은 공통 업무 정책과 워크스페이스 아키텍처를, `.agents/`는 에이전트 실행 계약을, Stage 99는 문서 형식을 소유합니다.
- 정확한 네이티브 모델 바인딩은 오직 [`model-routing-registry.json`](../../../.agents/roles/model-routing-registry.json)에만 둡니다.

### 본문과 규칙

#### 규범 규칙 표

권한 사슬(Authority Chain):

```text
Stage 00 shared policy
  -> provider adapter contract
  -> native runtime manifest
  -> scripts/validation checks
  -> Stage 03 Task evidence
```

권한 사슬은 단방향입니다. 공급자 파일은 제2의 정책 저장소가 될 수 없으며, 생성된 매니페스트나 테스트 픽스처는 규범적 권한을 갖지 않습니다.

정본 경계(Canonical Boundaries):

- `docs/00.workspace/`: 공통 업무 정책과 워크스페이스·사이트 기준선 아키텍처.
- `.agents/`: 에이전트 진입점과 라우팅, Role, Skill, 위임, 공통 용어집, 프롬프트 계약, 공급자 계약.
- `docs/03.specs/`: 아직 구현되지 않은 구조는 해당 패키지의 `design.md`에 둡니다. 상시 제품 규칙은 [`PRODUCT.md`](../../../PRODUCT.md), [`DESIGN.md`](../../../DESIGN.md), `config/{site,taxonomy,schemas}/`, [Stage 05](../../05.operations/README.md)에 둡니다.
- `.claude/`와 `.codex/`: 네이티브 매니페스트와 전송 래퍼 전용.
- `.agents/hooks.json`, `.agents/agents/`, `.agents/rules/antigravity-workspace.md`, `scripts/ops/antigravity-hook.mjs`: Antigravity 네이티브 매니페스트·규칙·Hook 전송 전용.
- `scripts/validation/`: 실행 가능한 문서·거버넌스 검증기; `scripts/lib/<domain>/`: 도메인별 공유 라이브러리.
- `scripts/ops/agent-hook-runtime.mjs`와 `scripts/lib/runtime/`: 공유 네이티브 Hook 런타임.
- `.agents/evaluations/`: 행동 평가 증거(런타임 권한 아님).

지원 공급자는 Claude, Codex, Antigravity 세 곳입니다. 새 공급자를 추가하려면 아키텍처 결정, 공급자 계약, 레지스트리 등록, 검증기 커버리지, 운영자 승인이 모두 필요합니다.

설계 원칙(Design Rules):

1. 공통 행동 규칙은 Stage 00 또는 `.agents/governance/`에 두고, 변동성이 큰 공급자 바인딩은 레지스트리나 네이티브 매니페스트에 분리합니다.
2. 규칙과 검증기가 중복되지 않도록 작고 닫힌 카탈로그를 유지합니다.
3. 모든 산출물은 하나의 의미 소유자와 하나의 실행 소유자를 가집니다.
4. 생성된 출력물은 원본 출처를 명시하며 결정론적으로 재현 가능해야 합니다.
5. 교차 공급자 변경에는 지원되는 모든 공급자에 대한 동등성(parity) 증거가 필요합니다.
6. 장기 존속 구조는 `docs/00.workspace/02.architecture/`(`WS-AD-####`, `WS-ADR-####`)의 아키텍처 기술서와 ADR에 기록합니다. 워크스페이스와 사이트 모두 동일하게 미구현 단계에서는 `design.md`, 구현 완료 후 기준선으로 승격하는 흐름을 따릅니다.
7. ADR 대체와 은퇴는 [수명주기 정책](0002-document-lifecycle.md#retirement)을, 구현된 설계의 승격은 [아키텍처 승격](0002-document-lifecycle.md#architecture-promotion)을 따릅니다.
8. 설계(`design.md`)는 이를 구현하는 패키지에 귀속되며, 디자인 시스템 원본은 `DESIGN.md`에 유지합니다.

#### 상태 전이 및 승인 절차

결정 기준(Decision Test):

변경이 아래 항목 중 하나 이상을 새로 확정할 때 Spec 패키지에 `design.md`를 작성합니다:

- 구성 요소의 경계 또는 인터페이스 소유자;
- 모듈 간 의존 방향;
- 경계에 도입되는 기술 또는 외부 의존성;
- 승인된 품질 속성 간의 트레이드오프;
- 새로운 지침 표면, 문서 종류, 또는 문서 단계.

해당 사항이 없으면 Spec에 `None:`과 사유를 적습니다. 형식만 채우기 위해 `design.md`를 작성하지 않습니다.

구현된 결정이 향후 여러 변경에 영향을 주거나, 공급자 지원·신뢰 경계·데이터 소유권·배포 토폴로지·장기 호환성 계약을 바꿀 때 `WS-ADR-####`로 기록합니다. 그 밖의 승격 위치는 [아키텍처 승격](0002-document-lifecycle.md#architecture-promotion)을 따릅니다. 아키텍처 변경은 활성화 전에 독립 검토를 받습니다.

#### 예외 처리 및 만료 규칙

- `scripts/ops/`와 `scripts/lib/runtime/`의 공유 네이티브 Hook 런타임은 `scripts/validation/` 바깥에서 공급자가 직접 호출하는 유일한 실행 표면입니다.

## 적용과 확인

### 적용 방법

1. 공통 규칙은 Stage 00 또는 `.agents/governance/`에, 정확한 모델 바인딩은 [`model-routing-registry.json`](../../../.agents/roles/model-routing-registry.json)에 배치합니다.
2. Role 또는 Hook 계약이 바뀔 때마다 공급자 투영을 재생성하고 대조합니다.
3. 구조 변경을 활성화하기 전에 독립 아키텍처 검토를 받습니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [공통 에이전트 거버넌스](../../../.agents/README.md) — 공통 에이전트 진입점 및 라우팅 허브.
- `requires`: [에이전트 하네스 및 자동화 정책](../../../.agents/governance/harness.md) — 하네스 수명주기와 집중 테스트.
- `defines`: [작업 시스템 구조 안내](../02.architecture/README.md) — 워크스페이스 아키텍처 기술서와 ADR 색인.
- `related`: [워크스페이스 제어 평면 아키텍처](../02.architecture/01.descriptions/0001-workspace-control-plane.md) — 6계층 제어 평면 토폴로지.
- `related`: [멀티 공급자 에이전트 런타임 및 Hook 아키텍처](../02.architecture/01.descriptions/0002-agent-runtime-and-hooks.md) — `.agents/`와 3개 공급자 투영의 구조도.
- `related`: [생성형 네이티브 투영 기반 공급자 중립 에이전트 권한 결정](../02.architecture/02.decisions/0001-provider-neutral-agent-authority.md) — 생성형 투영 권한 모델 ADR.
- `related`: [buenhyden.github.io 웹 애플리케이션 아키텍처](../02.architecture/01.descriptions/0005-buenhyden-web-application.md) — 상시 프런트엔드·라우팅·디자인 시스템 기준선.
- `related`: [buenhyden.github.io 콘텐츠 및 정적 내보내기 파이프라인](../02.architecture/01.descriptions/0006-buenhyden-content-and-export-pipeline.md) — 빌드 시점 콘텐츠·미디어·SEO·내보내기 파이프라인 기준선.
- `related`: [문서 템플릿 안내](../../99.templates/README.md) — Stage 99 프로필과 템플릿.

### 외부 근거

이 권한 사슬을 대체하는 외부 표준은 없으며, 공급자 구성원 검증은 `scripts/validation/validate-agent-imports.mjs`와 `scripts/lib/runtime/agent-runtime-catalog.mjs`로 강제합니다.
