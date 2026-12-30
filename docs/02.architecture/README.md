---
title: "아키텍처 안내"
version: "2.3.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-30"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 아키텍처 안내

## 문서 개요

### 목적과 독자

현재 진행 중인 사이트 개발(기능 추가와 재설계)의 일시적인 구조 설계를 두는 Stage 02 진입점입니다.
아키텍처 설명(`PROD-AD-####`)은 그 개발이 바꾸는 경계, 책임, 데이터 흐름, 품질을, ADR(`PROD-ADR-####`)은
대안 비교가 필요한 선택을 개발이 끝날 때까지 기록합니다.
독자는 진행 중인 설계를 확인하려는 사람과 `architect`, `architecture-reviewer`, `doc-governor` 역할입니다.

### 책임과 적용 범위

지속적인 제품 의미는 이 단계가 소유하지 않습니다. 제품 목적과 공개 문구는 [PRODUCT.md](../../PRODUCT.md),
시각 체계와 컴포넌트는 [DESIGN.md](../../DESIGN.md), 사이트·분류·스키마 계약은 `config/{site,taxonomy,schemas}/`, 배포와 운영 절차는
[운영 단계](../05.operations/README.md)가 소유합니다. 작업 시스템과 구현 완료된 `buenhyden.github.io` 웹 애플리케이션의
지속 기준선 아키텍처는 [워크스페이스 구조](../00.workspace/02.architecture/README.md)(`WS-AD-0001`~`0006`)가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                            | Purpose                                                               |
| :---------------------------------------------- | :-------------------------------------------------------------------- |
| [01.descriptions/](./01.descriptions/README.md) | 제품 아키텍처 설명(`PROD-AD-0006`)                                    |
| [02.decisions/](./02.decisions/README.md)       | 제품 아키텍처 결정(`PROD-ADR-0006`, `PROD-ADR-0067`, `PROD-ADR-0081`) |

진행 중인 설계가 없으면 하위 색인의 표는 비어 있으며 그 상태가 정상입니다.

##### Owners

설계는 Stage 01 요구사항과 진행 중인 Stage 03 Spec을 입력으로 받습니다. 개발이 끝나면 지속 의미를 위 소유자로 옮기고
소비자를 그 소유자로 바꾼 뒤 문서를 제거합니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)
- [수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)
- [문서 레지스트리](../99.templates/registry.json)

## 적용과 확인

### 적용 방법

연결된 현재 원본에서 작성·수정 절차와 필요한 입력을 확인합니다.

Working Rules:

형식, 경로, 식별자는 [Registry](../99.templates/registry.json), 소유권과 참조는
[문서 정책](../00.workspace/03.process/0003-documentation.md), 결정의 대체와 종료는
[수명주기 정책](../00.workspace/03.process/0002-document-lifecycle.md)이 소유합니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

- [요구사항](../01.requirements/README.md)
- [명세](../03.specs/README.md)

### 확인 기준

새 ADR은 `proposed`로 만들고 운영자의 지시가 있을 때 `accepted`로 올립니다. 상태가 바뀌면 결정 색인과 설명 색인을 함께 갱신합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
