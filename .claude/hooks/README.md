---
title: "Claude Hook 전송"
version: "1.6.1"
type: "common/service-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-28"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Claude Hook 전송

## 문서 개요

### 목적과 독자

Claude 네이티브 Hook 전송의 진입점입니다. 공통 행동은
[하네스 정책](../../.agents/governance/harness.md), 정확한 기능·이벤트·매처 바인딩은
[Hook 레지스트리](../../.agents/governance/hook-capability-registry.json)가 소유합니다.

이 폴더의 소유자는 frontmatter의 `owner`인 `agent-runtime-engineer`입니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

전송 어댑터 `runtime-adapter.mjs`는 Node `.mjs`입니다. Node.js 26 기준입니다(`.nvmrc`의 `26`, 루트 `package.json`의 `engines.node` `>=26.13.1`). 기준은 [환경 헌장](../../docs/00.workspace/05.environment/0002-environment-charter.md)이 정합니다. 어댑터는 제한된 시간 안에서 정리된 자식 환경으로 공유 코어를 호출합니다([provider.md](../provider.md)).

어댑터는 전송만 맡고 정책 결정·중립 직렬화·반복·추적·비밀값 제거는 공유 코어가 소유합니다. 문서화된 Claude 응답 필드만 내보내며 PreToolUse 응답에는 최상위 `systemMessage`를 쓰지 않습니다. 운영자 개인 Claude 구성이 같은 이벤트에 추가 Hook을 바인딩할 수 있고 그 중 하나가 거부할 수 있으므로, 개인 구성의 내용은 읽거나 복사하지 않고 운영자에게 확인합니다.

### 본문과 규칙

#### Service

##### Interfaces

네이티브 이벤트 설정은 [settings.json](../settings.json), 공급자 조건은
[provider.md](../provider.md)가 소유합니다. 어댑터는 전송만 맡고 정책 결정·중립 직렬화·
반복·추적·비밀값 제거의 공유 행동은 공유 코어가 소유합니다.

[공유 런타임](../../scripts/ops/agent-hook-runtime.mjs)이 공급자 중립 실행 진입점입니다.

| 직계 파일                                  | 역할                                                                                 |
| :----------------------------------------- | :----------------------------------------------------------------------------------- |
| [runtime-adapter.mjs](runtime-adapter.mjs) | 루트 검증, 네이티브 입력·응답 변환, 제한된 시간 내 공유 코어 호출과 비밀값 제거 진단 |

이 파일이 전체 실행 표면이며 폴더는 평평하게 유지합니다.

#### Failure Handling

현재 이 폴더를 운영하는 Runbook입니다. 전체 색인은 [운영 실행 절차 색인](../../docs/05.operations/03.runbooks/README.md)입니다.

- [WS-QUA-0001 검증 Runbook](../../docs/00.workspace/04.quality/0001-validation.md): 변경 표면에 맞는 검증 선택과 실행

문서 형식과 수명주기는 Stage 99와 현재 거버넌스 원본을 따릅니다.

차단 성격의 자식 실패는 어댑터가 네이티브 제한 시간 전에 문서화된 거부 JSON으로 돌려줍니다. 거부 사유에는 정책 규칙의 종류나 `CLAUDE_ADAPTER_TIMEOUT` 같은 실패 코드가 들어갑니다. 시간 초과는 요청을 판정하지 못했다는 뜻이므로 부하를 줄이고 같은 호출을 다시 시도합니다. 네이티브 제한 시간이 지나거나 Hook을 시작하지 못하면 어댑터의 출력은 없지만, 차단 바인딩 두 개는 `onFailure: "block"`이라 Claude Code가 동작을 막습니다. 다른 이벤트는 막지 않습니다([provider.md](../provider.md) Native Failure Observation). 정적 검사가 실패하면 변경을 멈추고 원본과 설정의 불일치를 고칩니다. 운영 소유자는 `agent-runtime-engineer`입니다.

## 적용과 확인

### 적용 방법

Capability Bindings:

현재 바인딩은 [Hook 레지스트리](../../.agents/governance/hook-capability-registry.json)에서
확인합니다. `allow` 의미와 비례하는 검증 경계는
[품질 정책](../../docs/00.workspace/04.quality/0002-quality.md)이 소유하며 바인딩 목록을 여기서 복제하지 않습니다.

허용과 함께 전달하는 문맥:

PreToolUse에서 공유 코어가 허용 결정에 안내 문맥을 붙이면, 어댑터는 `hookSpecificOutput.additionalContext`만
전달하고 허용으로 처리합니다. 최상위 `systemMessage`는 PreToolUse 응답에 쓰지 않습니다.
작업 루트 아래 파일을 편집할 때 적용되는 `AGENTS.md` 목록이 이 경로로 전달되며, 그 규칙은
[런타임 진입 계약](../../.agents/governance/runtime-entry.md#working-root-loading)이 소유합니다. SessionStart는 `session_id`와 `source`를 코어에 넘깁니다.

UserPromptSubmit은 `session_id`, 지원되는 `turn_id`/`prompt_id`, 현재 `prompt`를
기존 공유 코어에 전달합니다. 공용 intake는 요청 본문을 출력에 복제하지 않고
worktree·baseline·요청 식별자·digest와 브리핑 안내를 additionalContext로 돌려줍니다.
turn 식별자가 없으면 호출별 식별자를 사용하며 native 재전달의 중복 제거를 보장하지 않습니다.
이 문맥은 `discovered`, 표시는 `unobserved`입니다. 실제 응답에 이해한 내용을
보여주는 책임과 검증 의미는 [요청 처리 기준](../../docs/00.workspace/03.process/0001-sdlc.md#working-rules)이
소유합니다. 수집 실패가 명확한 작업에 대한 새 승인 장벽이 되지는 않습니다.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Interfaces와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
