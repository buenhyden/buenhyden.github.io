---
title: "공통 에이전트 거버넌스"
version: "3.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 공통 에이전트 거버넌스

## 문서 개요

### 목적과 독자

공개 블로그의 웹 페이지를 만들고 새로 디자인하고 배포하는 이 저장소에서 에이전트가 쓰는
공통 정책과 절차의 첫 진입점입니다. 사업 사이트와 API는 비공개 `hy-business.web`
저장소로 분리되어 이 저장소의 범위가 아닙니다. 작업의 단계와 주된 범위를 선택한 뒤 필요한 소유 문서만
읽습니다. 이 README는 탐색을 맡고 규칙 본문을 복제하지 않습니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.
게시 글의 작성은 이 저장소의 일이 아닙니다. 글은 발행 PR로만 들어오며 그 검토와 병합 규칙은
[승인 정책](../docs/00.workspace/04.quality/0003-approval.md#publication-pull-requests)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Authority:

| Path                                                | Purpose                                                                          |
| :-------------------------------------------------- | :------------------------------------------------------------------------------- |
| [governance/](./governance/README.md)               | 에이전트 실행 정책과 런타임 연결 계약                                            |
| [워크스페이스 기준](../docs/00.workspace/README.md) | 사람·에이전트 공통 업무 기준: SDLC·변경·승인·Git·문서·품질                       |
| [roles/](./roles/README.md)                         | 역할 책임과 인계, 모델·추론 설정의 레지스트리                                    |
| [skills/](./skills/README.md)                       | 공통 Skill 구성원과 재사용 절차                                                  |
| [knowledge/](./knowledge/README.md)                 | 저장소 지도와 Repository Vocabulary                                              |
| [prompts/](./prompts/README.md)                     | 재사용 프롬프트의 입력·출력·검증 계약                                            |
| [evaluations/](./evaluations/README.md)             | 결정론적 골든 데이터셋(`golden-dataset.json`)과 행동 평가 증거(런타임 권한 아님) |

Native Projections and Configuration:

| Path         | Purpose                                                                          |
| :----------- | :------------------------------------------------------------------------------- |
| `hooks.json` | Antigravity Hook 바인딩. Hook 레지스트리에서 생성합니다                          |
| `agents/`    | Antigravity Role 투영. Role 계약과 모델 레지스트리에서 생성합니다                |
| `rules/`     | Antigravity 네이티브 워크스페이스 규칙(`.agents/rules/antigravity-workspace.md`) |
| `config/`    | 공유 작업공간 저장소 계약과 이 저장소의 실행 profile                             |

Membership:

이 루트는 실제 파일·폴더 11개(`README.md`, `governance`, `roles`, `skills`, `knowledge`,
`prompts`, `evaluations`, `hooks.json`, `agents`, `rules`, `config`)만 구성원으로 갖는 닫힌 집합이며,
어느 것도 심볼릭 링크가 아닙니다. `hooks.json`, `agents`, `rules`는 지원 공급자인 Antigravity가 이
루트에서 찾는 native 표면입니다. `hooks.json`과 `agents`는 생성기 `scripts/setup/materialize-agent-provider-adapters.mjs`가
Hook 레지스트리(`governance/hook-capability-registry.json`)와
모델 레지스트리(`roles/model-routing-registry.json`)에서 만들며 손으로 고치지 않습니다.
`rules/antigravity-workspace.md`는 Antigravity 네이티브 규칙 로더가 읽는 경량 라우팅·경계 규칙이며
Stage 99 `common/antigravity-rule` 프로필을 따릅니다.
`config`의 소비자는 `scripts/lib/runtime/workspace-layout.mjs`와
`scripts/lib/runtime/workspace-identity.mjs`입니다.
`validate-agent-imports.mjs`는 빠지거나 연결이 잘못되거나 예상하지 않은 구성원을
`SHARED_AUTHORITY_LAYOUT`으로 보고하고 멈춥니다. 새 구성원은 실제 소비자를 이름으로 밝힌
별도 결정이 있을 때만 추가하며, 결정 전에 폴더를 먼저 만들지 않습니다. `workflows`,
`output-styles`와 Codex 전용 Skill 보기는 구성원이 아닙니다. 공통 행동 규칙 본문은 `governance`,
재사용 절차는 `skills`가 맡고 Codex는 `.agents/skills`를 직접 읽습니다. 구성원 변경은 이 검사기,
Stage 99 Registry, 이 라우터와 교차 링크 검사 범위를 한 변경에서 함께 고칩니다.

구성원 채택은 새 권한을 주지 않습니다. Skill 발견은 공개, 배포, 명령 실행, 위임, 신뢰,
전역 설정 접근을 허용하지 않습니다. `knowledge`·`prompts`·`evaluations` 문서는 행동을
승인하거나 승인 분류·범위 경계를 바꾸거나 유료 추론을 허가하지 못합니다. `knowledge`는 소유
원본을 가리키는 안내 계층이며 자격 증명이나 요구·설계·결정 본문의 사본을 두지 않습니다.

##### Owners

문서 형식과 템플릿은 [Stage 99](../docs/99.templates/README.md)가 소유합니다.
공급자별 로딩·신뢰 조건은 [.claude](../.claude/README.md)와
[.codex](../.codex/README.md)에서 확인합니다. 링크나 생성된 파일의 존재만으로
네이티브 호출이나 승인, 모델 사용 권한이 입증되지는 않습니다.

- [문서 템플릿](../docs/99.templates/README.md)

## 적용과 확인

### 적용 방법

[공통 시작·정책·Stage 라우팅](governance/agent-operation.md#entry-routing)을 먼저 읽습니다. 실제 권한은 해당 정책의 현재 승인 범위를 따릅니다.

- [문서 단계](../docs/README.md)
- [공통 지식 안내](knowledge/README.md)

### 확인 기준

검증 선택과 증거의 수준은 [품질 정책](../docs/00.workspace/04.quality/0002-quality.md)이 소유합니다.
공통 루트나 공급자 연결 변경은 관련 가져오기·문서·링크와 집중 런타임 검증을
선택하고 실제 명령과 결과를 소유 Task에 기록합니다. 정적 연결과 생성물의 일치는
네이티브 발견·호출·신뢰된 Hook 실행의 증거와 구분합니다.

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
