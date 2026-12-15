---
title: "참조 자료 안내"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
layer: "references"
---

# 참조 자료 안내

## Responsibility

### Purpose

여러 SDLC 산출물이 인용할 수 있는 연구, 감사, 조회 자료를 찾는 곳입니다. 예를 들어 재설계 전 접근성 감사나
성능 측정 자료가 여기에 옵니다. 참조 자료는 비규범 증거이며 정책이나 실행 경로를 대신하지 않습니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## Current Contents

### Paths

직접 자식과 관련 원본은 아래 탐색 링크에서 확인합니다.

Active Documents:

| Path                                    | Purpose                                                       |
| :-------------------------------------- | :------------------------------------------------------------ |
| [01.research/](./01.research/README.md) | `RES-####` — 출처 검토와 해석, 최종 결정 권한 없음(현재 없음) |
| [02.audits/](./02.audits/README.md)     | `AUD-####` — 특정 시점의 증거, Task 상태 권한 없음(현재 없음) |
| [03.data/](./03.data/README.md)         | `DATA-####` — 지속적인 조회 자료, 실행 권한 없음(현재 없음)   |

### Owners

세 범주는 Registry 프로필로 구분합니다. `01.research/`는 `reference/research-pack`과 `reference/research`,
`02.audits/`는 `reference/audit-pack`과 `reference/audit`, `03.data/`는 `reference/data-pack`과 `reference/data`
프로필을 따릅니다. 기록된 감사 출력과 자료는 캡처 당시의 바이트를 유지합니다.

- [문서 정책](../00.workspace/03.process/0003-documentation.md)

## Usage

### Entry Points

How to Work in This Area:

형식, 식별자, 메타데이터는 [Registry](../99.templates/registry.json)와
[템플릿 라우터](../99.templates/02.templates/README.md)에서 확인합니다. 출처와 관찰 날짜를 적고,
독립적으로 확인하지 않은 주장은 표시합니다.

- [연구](./01.research/README.md)
- [감사](./02.audits/README.md)
- [조회 자료](./03.data/README.md)

### Checks

참조 자료는 현재 소유자가 인용하는 동안만 유지합니다. 패키지 프로필의 상태는 `draft`, `in-review`, `published`,
`superseded`, `retired`이며 `published` 이후에는 `superseded`나 `retired`로만 전이합니다.
