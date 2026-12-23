---
title: "에이전트 역할 계약"
version: "1.9.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 에이전트 역할 계약

## 문서 개요

### 목적과 독자

Claude, Codex, Antigravity가 사용하는 공급자 중립 Role 계약의 진입점입니다.
현재 역할 구성원·분류·설명·모델 바인딩의 원본은
[model-routing-registry.json](model-routing-registry.json)입니다.
각 역할의 책임은 같은 폴더의 개별 Markdown 계약이 소유합니다. 생성된 공급자 파일과
평가 결과의 수치·날짜는 구성원 원본을 대신하지 않습니다.

### 책임과 적용 범위

포함:

- 공급자 중립 역할 계약과 역할별 단일 파일 구조
- 역할 구성원 레지스트리와 공급자 생성물의 연결
- 역할 권한 선언과 검증 소유자 안내

제외:

- 공급자 네이티브 구문과 Hook 전송 구현
- [Skill 라이브러리](../skills/README.md)가 소유하는 재사용 절차와 Lane
- 평가용 고정 목록을 구성원 원본으로 사용하는 방식

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                                                       | Purpose                                   |
| :--------------------------------------------------------- | :---------------------------------------- |
| [model-routing-registry.json](model-routing-registry.json) | 역할 구성원 레지스트리와 모델·추론 설정   |
| `<role>.md`                                                | 역할별 공급자 중립 계약; 역할마다 한 파일 |

이 폴더는 `README.md`, `model-routing-registry.json`과 역할별 Markdown을
평평하게 보관합니다. `code-reviewer`, `fullstack-website`, `test-automation`의 Lane 구성은
해당 Skill에서 찾으며 별도 공유 Role로 복제하지 않습니다.

[런타임 카탈로그](../../scripts/lib/runtime/agent-runtime-catalog.mjs)는 역할 권한과
투영의 실행 가능한 해석을 소유합니다.
[어댑터 생성기](../../scripts/setup/materialize-agent-provider-adapters.mjs)는 공급자별 출력을 만듭니다.
[가져오기 검증기](../../scripts/validation/validate-agent-imports.mjs)는 원본과 투영의 일치를 검사합니다.

##### Owners

###### Classification

Declared Authority:

레지스트리의 `scope`, `access_class`, `write_paths` 의미와 허용 조합은
레지스트리와 [범위 정책](../governance/scopes.md), 공급자별 투영은
[하네스 정책](../governance/harness.md)과 네이티브 어댑터에서 확인합니다.
`scope`는 이 역할이 쓰기 소유권을 행사하는 단일 범위 이름이며 역할 계약과 일치해야 합니다.
`access_class`는 모든 역할에 필수이고 `write_paths`는 `scoped-write`에서 필수이며
다른 두 분류에서는 허용되지 않습니다. 누락은 권한 상속이 아니라 스키마 오류입니다.
`read-only`, `scoped-write`, `full-write` 선언은 실제 런타임의 강제 범위와 구분합니다.
`full-write`는 투영에 추가 도구 제한을 넣지 않겠다는 명시적 선택입니다.
`scoped-write`는 네이티브 경로 제한을 만들지 않으며 역할 이름이 전달된 Claude 편집
도구의 선언 경로와 물리 도착 경로를 공유 Hook이 검사합니다. 하드 링크는 구분하지 않습니다.
작업공간 탈출과 보호 경로 판정이 먼저 적용되어 선언 경로가 그 거절을 해제하지 않습니다.

Claude에서 `read-only`는 `tools`를 Read·Glob·Grep으로 제한하고 셸·편집·위임 도구를
제외합니다. `scoped-write`는 `Agent`를 막아 제한 역할의 위임을 닫습니다.
Codex 하위 역할은 부모 권한을 상속하므로 읽기 전용 검토는 읽기 전용 부모
세션에서 실행합니다. 역할 이름이 전달되지 않은 호출(주 세션,
레지스트리에 없는 이름, Codex 세션)은 기본 허용을 유지하므로 그 경로의 역할 쓰기
권한을 닫힌 것으로 기술하지 않습니다.

Normative Language:

역할 계약에서 대문자로 쓴 MUST, MUST NOT, SHOULD, SHOULD NOT, MAY는 모두 대문자일 때만
[RFC 2119](https://www.rfc-editor.org/rfc/rfc2119)와 [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)의
BCP 14 의미를 가집니다. 이 낱말은 의무·권고·선택을 구분할 뿐 권한을 만들지 않습니다. 역할의
실제 권한은 위 선언된 범위와 [승인 정책](../../docs/00.workspace/04.quality/0003-approval.md)이 정합니다. 용어의 뜻은
[Repository Vocabulary](../knowledge/glossary.md)를 따릅니다.

Shell writes:

셸 쓰기의 지원 구문·대상 판정·미지원 형태와 잔여 한계는 `pre-edit-authority`의
실행 소유자가 정합니다. 지원 목록을 이 색인에 복제하지 않습니다.
[Hook 입력 판정](../../scripts/lib/runtime/agent-hook-runtime/hook-envelope.mjs)이 도구·역할
식별을 받고 [셸 대상 파서](../../scripts/lib/runtime/agent-hook-runtime/shell-write-targets.mjs)가
대상을 해석합니다. 제한 역할의 Claude `Bash`와 `PowerShell`은 쓰기 대상별 선언을 검사하고(대상을 알 수 없는 PowerShell 쓰기 cmdlet은 거절합니다) 다른
호출자는 이전 판정을 유지합니다. 권한 요청 시 명령 안전성은 별도 `permission-authority`가 판단합니다.
역할 이름이 없는 호출과 Codex 호출의 식별 한계는 실제 경로 제한의 증거로 취급하지 않습니다.
해석할 수 없는 변수·작업 위치·명령, 작업공간 밖·`/dev/`·`~` 대상과 인터프리터·
패키지 관리자·빌드·Git 등 파서가 지원하지 않는 실행 형태는 대상 판정에 도달하지 않습니다.
경로 범위 감사는 역할을 모르며 커밋을 역할별로 차단하지 않습니다. 해석 불가능한
모든 `scoped-write` 명령을 거절하면 읽기와 테스트도 막히므로 그렇게 하지 않습니다. 이 판정은 우발적 쓰기를 일부 막지만
의도적으로 시도한 쓰기까지 차단하지는 않습니다.

- [에이전트 운영](../governance/agent-operation.md)
- [하네스 정책](../governance/harness.md)

## 적용과 확인

### 적용 방법

새 역할은 [model-routing-registry.json](model-routing-registry.json)에 구성원으로 등록하고 같은 폴더에
역할별 Markdown 계약 하나를 둡니다. 공급자 생성물은 원본을 대신하지 않으므로 원본 계약과
레지스트리를 먼저 고친 뒤 어댑터 생성기로 갱신합니다.

- [공통 진입점](../README.md)
- [Skill 라이브러리](../skills/README.md)
- [공통 정책](../governance/README.md)

### 확인 기준

[하네스 정책](../governance/harness.md)과 [품질 정책](../../docs/00.workspace/04.quality/0002-quality.md)에서
변경 범위에 맞는 카탈로그·생성·가져오기 검증을 선택합니다. 원본을 먼저 수정하고
같은 논리적 변경에서 생성물을 갱신한 뒤 구성원 일치와 생성 고정점을 확인합니다.

```bash
node scripts/setup/materialize-agent-provider-adapters.mjs --provider claude --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider codex --check
node scripts/setup/materialize-agent-provider-adapters.mjs --provider antigravity --check
node scripts/validation/validate-agent-imports.mjs
```

역할 계약은 Registry의 `governance/role` 프로필을 따르며 수명주기 상태는 draft, in-review,
active, deprecated, superseded, retired입니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

규범 표현은 위에 링크한 RFC 2119와 RFC 8174를 따릅니다. 그 밖의 규칙은 연결한 저장소 문서가 소유합니다.
