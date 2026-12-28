---
title: "Codex 에이전트 매니페스트"
version: "1.4.2"
type: "common/service-readme"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-28"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Codex 에이전트 매니페스트

## 문서 개요

### 목적과 독자

공통 Role마다 하나의 Codex 매니페스트를 보관합니다. 네이티브 메타데이터와
원본 연결은 이 파일들이 맡고 역할 책임은 [공통 계약](../../.agents/roles/README.md)이 소유합니다.
TOML 메타데이터와 `developer_instructions`로 공통 계약을 연결합니다.

이 폴더의 소유자는 frontmatter의 `owner`인 `agent-runtime-engineer`입니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Codex가 읽는 TOML 매니페스트입니다. 매니페스트를 만드는 생성기와 검증기는 Node `.mjs`이며 Node.js 26 기준입니다(`.nvmrc`의 `26`, 루트 `package.json`의 `engines.node` `>=26.13.1`). 기준은 [환경 헌장](../../docs/00.workspace/05.environment/0002-environment-charter.md)이 정합니다.

쓰기 대상은 생성기가 만드는 역할별 `*.toml` 매니페스트뿐이며 하위 폴더를 만들지 않습니다. 역할 지시문은 복사하지 않고 `developer_instructions`가 원본 `.agents/roles/<agent-name>.md`로 연결합니다. 모델값은 레지스트리에서 도출하며 매니페스트를 직접 고쳐 원본과의 불일치를 숨기지 않습니다. `.codex/config.toml`은 이 폴더의 파일을 쓰는 실행에도 요청 시 승인과 작업공간 쓰기 샌드박스를 적용합니다.

### 본문과 규칙

#### Service

##### Interfaces

Codex와 다른 공급자는 각자의 네이티브 구문을 유지하며 역할 이름과 설명의
일치를 확인합니다. 재사용 절차는 [Skill](../../.agents/skills/README.md)이 소유합니다.
공급자 조건과 실제 강제 범위는 [provider.md](../provider.md)에서 확인합니다.

직계 파일은 `README.md`와 역할별 `*.toml`이며 하위 역할 폴더를 만들지 않습니다.
구성원과 정확한 모델값은 [모델 레지스트리](../../.agents/roles/model-routing-registry.json)에서 도출합니다.
공통 원본을 바꾼 뒤 생성기의 `--provider codex`로 해당 투영을 재생성합니다.

[어댑터 생성기](../../scripts/setup/materialize-agent-provider-adapters.mjs)가 생성 절차를 소유합니다.

#### Failure Handling

현재 이 폴더를 운영하는 Runbook입니다. 전체 색인은 [운영 실행 절차 색인](../../docs/05.operations/03.runbooks/README.md)입니다.

- [WS-QUA-0001 검증 Runbook](../../docs/00.workspace/04.quality/0001-validation.md): 변경 표면에 맞는 검증 선택과 실행

문서 형식과 수명주기는 Stage 99와 현재 거버넌스 원본을 따릅니다.

`validate-agent-imports.mjs`가 원본·레지스트리·공급자 투영의 불일치를 보고하면 멈추고, 원본을 고친 뒤 `--provider codex`로 재생성하여 다시 검사합니다. 네이티브 실행 증거는 이 검사와 별도로 기록합니다. 운영 소유자는 `agent-runtime-engineer`입니다.

## 적용과 확인

### 적용 방법

이 영역을 사용하거나 수정할 때 아래 확인 기준의 정규 진입점을 따릅니다.

역할 책임을 바꿀 때는 `.agents/roles/<agent-name>.md`를 고치고, 이 폴더에서는 `--provider codex` 재생성 결과만 반영합니다.

설치된 Codex의 사용자 정의 역할은 부모 권한을 상속하며 역할별 `sandbox_mode`를
지원하지 않습니다. 읽기 전용 검토는 읽기 전용 부모 세션에서 실행하고 실제 쓰기
거절을 별도로 확인합니다. 생성물과 일치한다는 사실은 그 실행 증거가 아닙니다.

### 확인 기준

[가져오기 검증기](../../scripts/validation/validate-agent-imports.mjs)는 원본·레지스트리·
공급자 투영의 일치를 검사합니다. 네이티브 실행 증거는 별도로 기록합니다.

```bash
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Interfaces와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
