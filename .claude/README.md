---
title: "Claude 런타임 어댑터"
version: "1.5.0"
type: "common/service-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# .claude

## 문서 개요

### 목적과 독자

Claude 네이티브 설정·역할 투영·Hook 전송의 진입점입니다.
[공통 라우터](../.agents/README.md)를 연결하며 공급자 차이는
[provider.md](provider.md)가 소유합니다.

이 폴더의 소유자는 frontmatter의 `owner`인 `agent-runtime-engineer`입니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Claude Code가 읽는 네이티브 설정·역할 투영·Hook 전송을 보관합니다. Hook 전송 `hooks/runtime-adapter.mjs`는 Node `.mjs`이며 Node.js 판본은 루트의 `.nvmrc`를 따릅니다. 기준은 [환경 헌장](../docs/00.workspace/05.environment/0002-environment-charter.md)이 정합니다.

Claude의 로딩·지원·신뢰 조건은 [provider.md](provider.md)가 소유합니다.

네이티브 권한 설정의 의미와 한계는 [provider.md](provider.md#working-rules)에서 확인합니다. Hook 바인딩의 이벤트·매처·차단 권한은 [Hook 레지스트리](../.agents/governance/hook-capability-registry.json)가 소유하며 이 폴더에서 복제하지 않습니다.

### 본문과 규칙

#### Service

##### Interfaces

Skill 구성원은 [공통 색인](../.agents/skills/README.md)에서, 공유 정책과 승인 경계는
[공통 라우터](../.agents/README.md)가 연결하는 소유 문서에서 확인합니다. 무시되는 개인 설정·메모리는
공유 원본이 아니며 거버넌스 이관을 위해 내용을 읽지 않습니다. 어댑터는 게시 풀 리퀘스트
병합·공개·신뢰 승인을 부여하지 않습니다.

#### Failure Handling

현재 이 폴더를 운영하는 Runbook입니다. 전체 색인은 [운영 실행 절차 색인](../docs/05.operations/03.runbooks/README.md)입니다.

- [WS-QUA-0001 검증 Runbook](../docs/00.workspace/04.quality/0001-validation.md): 변경 표면에 맞는 검증 선택과 실행

문서 형식과 수명주기는 Stage 99와 현재 거버넌스 원본을 따릅니다.

정적 연결 검사 `validate-agent-imports.mjs`가 실패하면 변경을 멈추고 원본·레지스트리·투영 중 어긋난 쪽을 고친 뒤 다시 검사합니다. 네이티브 발견·호출·신뢰된 Hook 실행은 정적 검사로 증명되지 않으므로 실제 관찰을 따로 기록합니다. Hook 전송의 예상 밖 거부는 운영자 구성의 Hook이 함께 동작하는지 운영자에게 확인하고 개인 구성 내용은 읽지 않습니다. 운영 소유자는 `agent-runtime-engineer`입니다.

## 적용과 확인

### 적용 방법

작업환경 정책은 `docs/00.workspace/**`, 공통 실행 규약과 Role·Skill 본문은 `.agents/**`에서 고치고 이 폴더에서는 네이티브 투영만 갱신합니다. 역할 미러는 생성기로 재생성하고, `.claude/skills/<name>`은 Windows 이식성을 위해 심볼릭 링크 대신 `scripts/setup/materialize-skill-provider-links.mjs --write`가 `.agents/skills/<name>`에서 렌더링하는 바이트 동일 미러 복사본으로 유지합니다. 개인 설정과 메모리는 공유 원본이 아니므로 변경 대상이 아닙니다.

Adapter Surface:

| 직계 항목                      | 찾을 내용                                      |
| :----------------------------- | :--------------------------------------------- |
| [CLAUDE.md](CLAUDE.md)         | 루트 `CLAUDE.md`가 가져오는 네이티브 시작 순서 |
| [provider.md](provider.md)     | Claude 로딩·지원·신뢰 조건                     |
| [agents/](./agents/README.md)  | 생성된 역할 투영                               |
| [skills/](./skills/)           | 공통 Skill 폴더에서 렌더링된 미러 복사본       |
| [settings.json](settings.json) | 네이티브 이벤트 등록                           |
| [hooks/](./hooks/README.md)    | Claude 전송 계약                               |

### 확인 기준

[품질 정책](../docs/00.workspace/04.quality/0002-quality.md)에 따라 가져오기와 변경 범위의 검증을
선택합니다. 원본을 수정한 뒤 같은 입력으로 Role을 재생성했을 때 결과가 달라지지 않는지
확인합니다. 정적 연결과 네이티브 호출 결과는 구분합니다.

```bash
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Interfaces와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
