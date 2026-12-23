---
title: "운영 안내 색인"
version: "2.4.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
layer: "operations"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 운영 안내 색인

## 문서 개요

### 목적과 독자

사이트 운영의 목적, 독자, 전제, 정상 흐름을 설명하는 Guide를 찾는 곳입니다. 사람의 정책은
[운영 정책](../02.policies/README.md), 명령 흐름은 [실행 절차](../03.runbooks/README.md), 사건 사실은
[사고 기록](../04.incidents/README.md)에서 찾습니다. 독자는 운영 흐름을 이해하려는 사람과 `doc-writer`, `info-architect` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 권한과 실행 상태는 연결된 정책과 Task가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

이 폴더에는 이 README와 `####-<slug>.md` 형식의 Guide 문서만 둡니다.

Active Documents:

| Path                                                                                                 | Purpose                                                                                           |
| :--------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| [0001-design-system-usage.md](./0001-design-system-usage.md)                                         | `GDE-0001` — `@buenhyden/design-system` 스타일·웹폰트·테마·프리미티브 활용 및 갱신 가이드         |
| [0002-web-implementation-and-content-pipeline.md](./0002-web-implementation-and-content-pipeline.md) | `GDE-0002` — Next.js 정적 라우트·`prebuild` 파이프라인·콘텐츠 로더·검색·SEO 구현 가이드           |
| [0003-code-review-and-pr-guide.md](./0003-code-review-and-pr-guide.md)                               | `GDE-0003` — 자동화 vs 의미적 리뷰 역할 분리, 위험 등급별 리뷰, PR 크기·트리아지·병합 운영 가이드 |

##### Owners

이 폴더의 문서는 `operation/guide` 프로필의 Guide이며 `GDE-####` ID를 가집니다. Guide는 한 가지 독자 목적을 설명하고,
승인과 보안 경계는 Policy, 명령 순서는 Runbook이 소유합니다.

- [템플릿](../../99.templates/README.md)
- [안내 템플릿](../../99.templates/02.templates/05.operations/guide.template.md)

## 적용과 확인

### 적용 방법

형식, 필수 heading, 경로, ID, 상태는 [레지스트리](../../99.templates/registry.json)에서 확인합니다.
검증 명령은 [WS-QUA-0001](../../00.workspace/04.quality/0001-validation.md)에서 변경 범위에 맞게 고릅니다.

- [운영 루트](../README.md)
- [운영 정책](../02.policies/README.md)
- [실행 절차](../03.runbooks/README.md)
- [사고 기록](../04.incidents/README.md)

### 확인 기준

`operation/guide` 프로필은 `draft`에서 `in-review`를 거쳐 `active`가 되고 `deprecated`, `superseded`, `retired`로 끝납니다.
발급한 ID는 다시 쓰지 않으며 처분된 문서는 ID와 현행 소유자로 인용하고 링크하지 않습니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
