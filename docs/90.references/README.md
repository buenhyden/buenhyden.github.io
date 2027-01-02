---
title: "참조 자료 안내"
version: "2.2.1"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 참조 자료 안내

## 문서 개요

### 목적과 독자

여러 SDLC 산출물이 인용할 수 있는 연구, 감사, 조회 자료를 찾는 곳입니다. 예를 들어 재설계 전 접근성 감사나
성능 측정 자료가 여기에 옵니다. 참조 자료는 비규범 증거이며 정책이나 실행 경로를 대신하지 않습니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                    | Purpose                                                             |
| :-------------------------------------- | :------------------------------------------------------------------ |
| [01.research/](./01.research/README.md) | `RES-####` — 출처 검토와 해석, 최종 결정 권한 없음(현재 없음)       |
| [02.audits/](./02.audits/README.md)     | `AUD-####` — 특정 시점의 증거, Task 상태 권한 없음(`AUD-0001` 등록) |
| [03.data/](./03.data/README.md)         | `DATA-####` — 지속적인 조회 자료, 실행 권한 없음(현재 없음)         |

##### Owners

세 범주는 Registry 프로필로 구분합니다. `01.research/`는 `reference/research-pack`과 `reference/research`,
`02.audits/`는 `reference/audit-pack`과 `reference/audit`, `03.data/`는 `reference/data-pack`과 `reference/data`
프로필을 따릅니다. 기록된 감사 출력과 자료는 캡처 당시의 바이트를 유지합니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)

## 적용과 확인

### 적용 방법

형식, 식별자, 메타데이터는 [Registry](../99.templates/registry.json)와
[템플릿 라우터](../99.templates/02.templates/README.md)에서 확인합니다. 출처와 관찰 날짜를 적고,
독립적으로 확인하지 않은 주장은 표시합니다.

- [연구](./01.research/README.md)
- [감사](./02.audits/README.md)
- [조회 자료](./03.data/README.md)

### 확인 기준

참조 자료는 현재 소유자가 인용하는 동안만 유지합니다. 패키지 프로필의 상태는 `draft`, `in-review`, `published`,
`superseded`이며 `published` 이후에는 `superseded`로만 전이합니다. 더 인용하지 않는 자료는 지우고 색인에 종료 행을 남깁니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
