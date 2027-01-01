---
title: "공통 프롬프트 계약"
version: "2.1.1"
type: "common/stage-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 공통 프롬프트 계약

## 문서 개요

### 목적과 독자

반복 작업이 무엇을 입력받고 무엇을 출력하며 어떻게 검증되는지 정리한 공급자 중립
프롬프트 계약을 찾는 곳입니다. 모델 식별자와 추론 설정은
[모델 레지스트리](../roles/model-routing-registry.json), 모델 선택과 출처 규칙은
[프롬프트 정책](../governance/prompt.md)이 소유합니다. 커밋 메시지 문법은
`commitlint.config.ts`가 사용하는 공유 규칙 `scripts/lib/git/commit-message-contract.mjs`가
소유합니다.

### 책임과 적용 범위

포함:

- 반복 인계·변경 검토·문서 영향·커밋 메시지 작성·문서 거버넌스 키트 적용의 입력과 출력
- 호출 시점·필수 입력·출력 형태·검증 계약

제외:

- 모델값·공급자 가용성·계정 사용 권한
- 커밋 구문·린트·포맷 설정
- [역할](../roles/README.md)의 행동과 [Skill](../skills/README.md)의 실행 절차
- 한 회차에만 쓰는 작업 지시. 그런 지시는 그 회차의 Task나 브리프에 둡니다
- 자격증명·비공개 원문·미발행 초안·숨은 지시

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

해당 계약의 `Invocation`이 지정하는 시점에 읽습니다. 읽기가 승인이나 범위 확대를
뜻하지 않습니다. [승인 정책](../../docs/00.workspace/04.quality/0003-approval.md)과
[하네스 정책](../governance/harness.md)이 승인과 비용 경계를 소유합니다.
다섯 계약의 입력과 출력은 네트워크·유료 추론·공급자 계정을 요구하지 않습니다.

| Path                                                 | Purpose                              |
| :--------------------------------------------------- | :----------------------------------- |
| [apply-docs-governance.md](apply-docs-governance.md) | 문서 거버넌스 키트 적용 입력·검증    |
| [context-handoff.md](context-handoff.md)             | 작업 문맥 인계 생성과 검증 절차 연결 |
| [review-change.md](review-change.md)                 | 변경 검토                            |
| [documentation-impact.md](documentation-impact.md)   | 문서 영향과 기존 소유자 확인         |
| [commit-message.md](commit-message.md)               | 커밋 메시지 작성 입력과 검증         |

##### Owners

이 폴더의 계약은 Registry의 `governance/prompt-contract` 프로필을 따르는 공급자 중립
문서입니다.

이 폴더는 재사용 실행 계약만 소유합니다. 회차별 기준선·판정·검증·미실행·인수 기록은 프롬프트에
쌓지 않습니다. 회차의 실행·기준 결정은 그 회차를 소유한 Task가, 시점 증거는
그 Task의 증거 기록이 보존합니다. 표의 계약 상태는 문서 수명주기 상태이며 업무의 완료·인수
상태가 아닙니다. 상시 규칙은 정책, 요구는 Stage 01이 소유하고 이 폴더에 보관용 하위 폴더를
두지 않습니다. 모델 선택은 모델 레지스트리와 프롬프트 정책이, 역할 행동과 Skill 실행 절차는
각각 역할과 Skill 색인이 소유합니다.

- [프롬프트 정책](../governance/prompt.md)
- [승인 정책](../../docs/00.workspace/04.quality/0003-approval.md)

## 적용과 확인

### 적용 방법

Invocation:

호출 시점은 각 계약의 `Invocation`이 정합니다. 새 계약은 입력·출력·검증을 갖추고 위
표에 연결하며 모델값·계정 권한·자격증명을 담지 않습니다.

- [공통 진입점](../README.md)
- [에이전트 운영](../governance/agent-operation.md)

### 확인 기준

Versioning:

식별자와 개정 원칙은 [문서 정책](../../docs/00.workspace/03.process/0003-documentation.md)과
[수명주기 정책](../../docs/00.workspace/03.process/0002-document-lifecycle.md)을 따릅니다.
입력·출력·검증의 행동 변경과 문구 수정은 구분하며 구성원과 공급자 주장을 여기서 재정의하지 않습니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
```

Retirement:

호출자가 사라지거나 의미가 다른 소유자로 옮겨가면
[수명주기 정책](../../docs/00.workspace/03.process/0002-document-lifecycle.md)에 따라 소비자 전환과 종료 처분을 검토합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
