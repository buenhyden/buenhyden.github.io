---
title: "운영 문서 안내"
version: "2.6.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
layer: "operations"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 운영 문서 안내

## 문서 개요

### 목적과 독자

공개 블로그 사이트(`https://buenhyden.github.io/`)를 사람이 안전하게 운영하기 위한 Stage 05 진입점입니다.
운영 설명은 한국어로 제공하며 명령, 경로, ID, 상태값과 필수 heading은 계약을 유지합니다.
에이전트 실행 권한은 [에이전트 거버넌스](../../.agents/README.md)가 소유하며 이 README는 탐색만 맡습니다.
독자는 사이트를 운영하는 사람과 운영 문서를 작성·검토하는 `doc-writer`, `incident-response-commander` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.
에이전트용 진입점은 [AGENTS.md](AGENTS.md)입니다. 이 단계는 구현되어 검증된 기능을 입력으로 받아 안내, 정책,
실행 절차, 사고 기록을 내놓습니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

| Path                                    | Purpose                                             |
| :-------------------------------------- | :-------------------------------------------------- |
| [01.guides/](01.guides/README.md)       | 운영 목적, 전제, 정상 흐름의 설명(`GDE-0001~0003`)  |
| [02.policies/](02.policies/README.md)   | 사람의 승인, 보안, 공개 경계, 예외 정책(`POL-0001`) |
| [03.runbooks/](03.runbooks/README.md)   | 실행 위치, 명령 순서, 중단과 복구(`RUN-0003`)       |
| [04.incidents/](04.incidents/README.md) | 실제 사고의 사실과 사후 분석(현재 기록 없음)        |

##### Owners

운영 문서는 네 종류이며 하위 폴더마다 하나의 종류를 소유합니다. Guide(`GDE-####`), Policy(`POL-####`),
Runbook(`RUN-####`)은 `draft`, `in-review`, `active`, `deprecated`, `superseded`, `retired` 상태를 쓰고,
Incident는 `open`, `investigating`, `mitigated`, `resolved`, `closed`, Postmortem은 `draft`, `in-review`, `published`, `superseded` 상태를 씁니다.

- [템플릿](../99.templates/README.md)

## 적용과 확인

### 적용 방법

관련 하위 색인에서 현재 소유 문서를 먼저 확인합니다. 새 문서의 형식, 경로, 식별자, 상태는
[레지스트리](../99.templates/registry.json), 배치와 수명주기는 [문서 정책](../00.workspace/03.process/0003-documentation.md)과
[수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)에서 확인합니다.
문서에 명령이 있다는 사실은 실행 승인이 아닙니다.

- [요구사항](../01.requirements/README.md)
- [명세](../03.specs/README.md)
- [참조](../90.references/README.md)

### 확인 기준

```bash
node scripts/validation/validate-document-index-parity.mjs --operations-directory docs/05.operations
node scripts/validation/validate-document-profiles.mjs --check
```

릴리스 사실은 Release Please가 만든 tag, GitHub Release, `CHANGELOG.md`가 보유하며 별도 릴리스 문서를 만들지 않습니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
