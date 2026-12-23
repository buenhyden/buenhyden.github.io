---
title: "공통 에이전트 정책"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 공통 에이전트 정책

## 문서 개요

### 목적과 독자

에이전트 실행 정책(A 계층)을 주제별로 찾는 곳입니다. 사람과 에이전트가 함께 지키는
업무 기준(W 계층)은 [워크스페이스 기준](../../docs/00.workspace/README.md)이 소유하며,
이 폴더의 정책은 그 규칙을 복제하지 않고 실행 차이만 둡니다. 공급자 어댑터와 역할·Skill은
해당 소유 문서를 연결하며 같은 규칙을 별도로 정의하지 않습니다. 모든 정책은 이 저장소의 일,
곧 블로그 사이트의 구현·재디자인·배포와 발행 PR 검토를 위해 존재합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                     | Purpose                                                                                                                                                                                               |
| :--------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [agent-operation.md](agent-operation.md) | 시작·실행·위임·인계·보고 — 위임하는 세션과 Role — `session-context`·`compaction-recovery` Hook(권고), 세션 수집 Hook, `admit-brief.mjs`·`validate-handoff.mjs`(수동) — 메모리를 증거로 쓰지 않는 판단 |
| [harness.md](harness.md)                 | 구성원·공급자 경계·Hook·평가·자동화 — `.claude`, `.codex`, Antigravity 투영 — `validate-agent-imports.mjs`(수동), Hook 레지스트리(Hook) — 네이티브 Hook 전달과 공급자 호출(미관측)                    |
| [prompt.md](prompt.md)                   | 프롬프트와 모델 선택 — `.agents/prompts`, 모델 레지스트리 — `validate-agent-imports.mjs`의 모델 위임 검사(수동) — 실행 시점의 모델 가용성                                                             |
| [scopes.md](scopes.md)                   | 범위 선택과 쓰기 소유권 — 모든 Role, working root `AGENTS.md` — `pre-edit-authority` Hook의 읽기 전용 Role 쓰기 거부 — 범위 선택 판단, Codex 셸 쓰기                                                  |

형식 선언과 스키마의 의미는 [0003-documentation.md](../../docs/00.workspace/03.process/0003-documentation.md)가 소유합니다.
워크스페이스 정책의 같은 색인은 [워크스페이스 기준](../../docs/00.workspace/README.md)에 있습니다.
이 표는 탐색 색인입니다. 규칙 본문은 각 정책 파일에 있고, 검사가 없는 규칙은 기록과
리뷰로만 지켜집니다. 괄호는 검사가 실행되는 곳입니다. "수동"은 작업자가 직접 실행하는 명령,
"Hook"은 공급자 Hook입니다. 검사기나 Hook을 추가하거나 제거할 때는 같은 변경에서 이 표를 고칩니다.

Runtime Connection Owners:

Claude·Codex·Antigravity의 채택·연결 경계는 아래 원본에서 확인합니다.
역할 구성원은 모델 레지스트리에서 도출하며 생성물과 이 표가 구성원을 정하지 않습니다.

| Path                                                                         | Purpose                                        |
| :--------------------------------------------------------------------------- | :--------------------------------------------- |
| [runtime-entry.md](runtime-entry.md)                                         | 루트 진입 파일과 working root의 로딩 경계      |
| [runtime-coverage.md](runtime-coverage.md)                                   | 연결 범주와 검증 수준                          |
| [../roles/model-routing-registry.json](../roles/model-routing-registry.json) | 모델 레지스트리 — 정확한 모델·추론 설정        |
| [hook-capability-registry.json](hook-capability-registry.json)               | Hook 레지스트리 — 기능·이벤트·매처 바인딩      |
| [interaction-policy.json](interaction-policy.json)                           | 질문 예산 — task당 최대 질문 수와 소진 시 처리 |
| [../../.claude/provider.md](../../.claude/provider.md)                       | Claude 공급자 — 네이티브 차이                  |
| [../../.codex/provider.md](../../.codex/provider.md)                         | Codex 공급자 — 네이티브 차이                   |

##### Owners

이 폴더의 정책 문서는 Registry의 `governance/rule` 프로필을, `runtime-entry.md`와
`runtime-coverage.md`는 `governance/provider` 프로필을 따릅니다. 형식 레지스트리와 스키마는 Stage 99의
[`01.contracts/`](../../docs/99.templates/01.contracts/)가 소유합니다. 런타임 연결 표는 공급자 중립 계약의
소유자를 연결할 뿐 그 규칙을 이 색인에서 다시 정의하지 않습니다.

- [SDLC](../../docs/00.workspace/03.process/0001-sdlc.md)

## 적용과 확인

### 적용 방법

Maintenance Rules:

주제 소유권·배치·참조는 [문서 정책](../../docs/00.workspace/03.process/0003-documentation.md), 생성과 종료 처분은
[수명주기 정책](../../docs/00.workspace/03.process/0002-document-lifecycle.md), 실행 증거와 인계는
[운영 정책](agent-operation.md)을 따릅니다. 현재 Task의 진행 기록은 이 색인에 넣지 않습니다.

- [공통 진입점](../README.md)
- [Stage 99](../../docs/99.templates/README.md)

### 확인 기준

[품질 정책](../../docs/00.workspace/04.quality/0002-quality.md)에서 위험과 변경 범위에 맞는 문서 형식·링크·거버넌스
검증을 선택합니다.

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

`governance/rule` 프로필의 수명주기 상태는 draft, in-review, active, deprecated,
superseded, retired입니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
