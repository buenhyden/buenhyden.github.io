---
title: "생성형 네이티브 투영 기반 공급자 중립 에이전트 권한 결정"
version: "1.1.1"
type: "governance/workspace-architecture-decision"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-ADR-0001"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# 생성형 네이티브 투영 기반 공급자 중립 에이전트 권한 결정

## 문서 개요

### 목적과 독자

이 결정 기록은 저장소가 공급자별 규칙 집합을 따로 작성하지 않고 `.agents/` 아래에 닫힌 단일 공급자 중립 권한 코어를 두고 Claude·Codex·Antigravity용 얇은 네이티브 투영을 생성하는 이유를 기록합니다. 에이전트 런타임 변경을 평가하는 유지보수자, `architect`, `agent-runtime-engineer`, 리뷰어가 읽습니다.

### 책임과 적용 범위

이 결정은 `.agents/`(정본 Role, Skill, 정책, 레지스트리)와 공급자 네이티브 표면(`.claude/`, `.codex/`, `.agents/hooks.json`, `.agents/agents/`, 공유 훅 전송 계층) 간의 관계를 규율합니다. 개별 훅 바인딩과 모델 ID는 [`hook-capability-registry.json`](../../../../.agents/governance/hook-capability-registry.json)과 [`model-routing-registry.json`](../../../../.agents/roles/model-routing-registry.json)이 계속 소유합니다.

## 내용 계약

### 입력과 전제

- [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md)에 따라 지원 공급자는 Claude, Codex, Antigravity 세 곳입니다.
- 네이티브 로딩과 기능 차이는 [런타임 커버리지 매트릭스](../../../../.agents/governance/runtime-coverage.md)에 요약되어 있습니다.

### 본문과 규칙

#### 현재 맥락과 결정 동인

이 저장소는 매니페스트 형식, 훅 이벤트 스키마, 폴더 진입 로딩 규칙이 서로 다른 세 네이티브 에이전트 런타임(Claude, Codex, Antigravity)으로 유지보수됩니다. 단일 정본 권한이 없으면 다음 문제가 발생합니다:

- Role 경계, 셸 호출 차단, Skill 절차가 공급자마다 어긋납니다.
- 리뷰어가 어떤 매니페스트가 규칙 원본이고 어떤 파일이 낡은 복사본인지 구분할 수 없습니다.
- 안전 차단 규칙을 추가하거나 강화할 때 세 형식을 수동으로 수정해야 해 오류가 발생하기 쉽습니다.

#### 검토한 대안

1. **단일 공급자 종속**: 하나의 공급자(예: Claude 전용)만 지원하고 나머지 어댑터를 제거합니다. 작업과 장비에 따라 Claude, Codex, Antigravity를 병행 사용하므로 기각했습니다.
2. **수동 동기화 병렬 공급자 루트**: `.claude/`, `.codex/`, `.agents/agents/`를 독립적으로 작성하고 수동 리뷰로 맞춥니다. 병렬 산문과 훅 타임아웃이 필연적으로 드리프트해 세션 간 침묵하는 안전 공백을 만들므로 기각했습니다.
3. **닫힌 `.agents/` 정본 + 생성형 네이티브 투영 + 공유 훅 코어(채택)**: 모든 Role, Skill, 정책, 실행 레지스트리를 `.agents/`에 두고, `scripts/setup/materialize-agent-provider-adapters.mjs`와 `materialize-skill-provider-links.mjs`로 공급자 매니페스트를 결정론적으로 생성하며, 모든 네이티브 훅을 `scripts/ops/agent-hook-runtime.mjs`로 통합하고 `validate-agent-imports.mjs`로 패리티를 강제합니다.

#### 선택된 결정과 이유

**대안 3**을 채택합니다: `.agents/`를 닫힌 정본 권한 루트로 유지하고 모든 공급자 네이티브 매니페스트(`.claude/**`, `.codex/**`, `.agents/hooks.json`, `.agents/agents/**`)는 제2의 정책 저장소가 아닌 생성형 투영으로만 취급합니다.

채택 사유:

- **단방향 권한 사슬**: 모든 안전 규칙, 모델 시맨틱 클래스, 타임아웃이 하나의 편집 원본과 결정론적 파생 투영을 가집니다.
- **자동 패리티 강제**: `validate-agent-imports.mjs`와 `materialize-* --check`가 병합 전에 드리프트, 타임아웃 불일치, 미승인 `.agents/` 구성원을 탐지합니다.
- **공유 Fail-closed 전송 로직**: 셸 호출 차단과 편집 전 쓰기 권한 검사가 `scripts/ops/`와 `scripts/lib/runtime/` 한 곳에 존재하며, `scripts/ops/antigravity-hook.mjs` 같은 얇은 공급자 심은 전송 차이만 처리합니다.

#### 긍정적·부정적 영향 및 후속 조치

**긍정적 영향**:

- 교차 공급자 규칙 갱신을 한 정본 위치에서 수행해 재현 가능하게 전파할 수 있습니다.
- 새 작업 루트(`AGENTS.md` + `@AGENTS.md` `CLAUDE.md` 심)가 세 런타임에 걸쳐 기계적으로 동기화됩니다.

**부정적 영향 및 트레이드오프**:

- 레지스트리, Role, Skill 수정 후 생성기(`--provider <claude|codex|antigravity>`) 실행이 필요해 거버넌스 변경 단계가 하나 추가됩니다.
- 공급자별 런타임 한계(예: Antigravity의 `PermissionRequest` 이벤트·도구별 Role 식별자 부재, 티어 전용 `model` 필드)는 숨기지 않고 정직하게 문서화해야 합니다.

**후속 조치**:

- `.agents/`, `.claude/`, `.codex/` 또는 런타임 스크립트가 변경될 때마다 CI `documents` 잡에서 `validate-agent-imports.mjs`와 `materialize-* --check`를 실행합니다.
- 공급자 버전이 바뀔 때는 정적 투영 패리티와 별개로 활성 Task에 라이브 네이티브 수용 관측 결과를 기록합니다.

## 적용과 확인

### 적용 방법

Role, Skill, 모델, 훅 변경은 오직 `.agents/`와 실행 레지스트리에서만 작성한 뒤 `scripts/setup/materialize-agent-provider-adapters.mjs`로 네이티브 투영을 재생성하고 `validate-agent-imports.mjs`로 검증합니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
```

## 관계와 출처

### 관련 문서

- `designs`: [멀티 공급자 에이전트 런타임 및 Hook 아키텍처](../01.descriptions/0002-agent-runtime-and-hooks.md) — 이 결정이 구현된 런타임 구성 요소 구조.
- `requires`: [에이전트 거버넌스 아키텍처 정책](../../03.process/0005-architecture.md) — 단방향 권한 사슬과 공급자 편입 기준 소유.
- `requires`: [에이전트 하네스 및 자동화 정책](../../../../.agents/governance/harness.md) — 하네스 수명주기, 투영 생성 절차, 훅 한계 소유.
- `requires`: [런타임 커버리지 매트릭스](../../../../.agents/governance/runtime-coverage.md) — 정적 패리티와 라이브 런타임 증거 구분 소유.

### 외부 근거

이 레이아웃을 강제하는 외부 표준은 없으며, 공급자별 네이티브 로딩 제약은 `.claude/provider.md`, `.codex/provider.md`, [Antigravity Subagents Documentation](https://antigravity.google/docs/subagents)에 기록되어 있습니다.
