---
title: "화면 언어에 맞는 라벨"
version: "1.0.2"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0007"
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 요청사항에서 남아 있는 작업이 있는지 검토해서 이어서 계속 진행한다; version 1.0.0 approved by the operator on 2026-12-24; the labels and failure rules added in 1.0.1 await the operator's approval"
---

# 화면 언어에 맞는 라벨

## 문서 개요

### 목적과 독자

한국어 화면에 남은 영어 라벨과 영문 카드의 읽기 시간 표기를 고치는 변경의 동작 계약과 수용 기준입니다.
구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

`src/components`가 직접 쓰는 라벨, 디자인 시스템 부품에 넘기지 않아 영어 기본값이 나오는 라벨, 카드의 읽기 시간,
다섯 파일에 중복된 이미지 변환 함수가 대상입니다. 디자인, 주소, 콘텐츠, 의존성은 바꾸지 않습니다.

## 내용 계약

### 입력과 전제

- 한국어 화면에 영어 라벨이 남아 있습니다. 아카이브의 `Sort order`, `Layout view`, `Tags`, 프로젝트의 `Project visibility`, 홈의 `Daylight horizon`과 `Midnight horizon`, 광고 자리의 `Featured Promotion Slot`과 `Sponsored slot reserved`, 상단 메뉴의 `Primary`, 언어 선택의 `Select language`, 글의 `Previous and Next Navigation`입니다. 검색어를 넣으면 나오는 `Clear search`, 태그가 많으면 나오는 `Show all`과 `Show less`, 홈 시리즈의 `N parts`, 프로젝트 상세의 `Stack`, 소개의 `Email`도 있습니다. 대부분 화면 낭독기가 읽는 이름입니다.
- 영문 홈과 아카이브의 카드는 읽기 시간을 `5min read`처럼 붙여 씁니다. 글 화면은 `5 min read`로 띄어 씁니다.
- `toVariant()`가 컴포넌트 다섯 개에 똑같이 있습니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

화면에 보이거나 화면 낭독기가 읽는 라벨을 그 화면의 언어로 제공합니다. 두 언어의 동등한 제공은
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)이 소유합니다.

다음은 범위 밖입니다.

- 디자인 의도로 두 언어에 같은 영어를 쓰는 짧은 머리말(kicker)은 바꾸지 않습니다.
- 홈 주제 캐러셀의 `Portal carousel`은 바꾸지 않습니다. 패키지가 그리는 제목으로 바꾸면 이름도 바뀌지만 제목 크기가 달라져, 디자인 시스템이 이름만 받게 되기를 기다립니다.
- 원고의 값은 바꾸지 않습니다. 프로젝트 기간의 `Present`, 분야와 기술 이름이 여기에 듭니다.
- 기술 상세와 아카이브에서 제목이 `h1`에서 `h3`로 건너뛰는 것은 바꾸지 않습니다. 원인이 원고와 패키지의 카드에 있습니다.

#### Behavior Contract

##### Inputs and Outputs

- 위의 라벨은 `src/i18n`의 사전에서 오며, 한국어 화면에서는 한국어로, 영어 화면에서는 영어로 나옵니다.
- 카드의 읽기 시간은 한국어에서 `5분 읽기`, 영어에서 `5 min read`입니다. 글 화면의 표기도 같습니다.
- 이미지 변환 함수는 한 곳에 있고 다섯 컴포넌트가 함께 씁니다. 그려지는 이미지는 그대로입니다.

##### Failure Behavior

- 사전에 라벨이 빠지면 타입 검사가 실패합니다.
- 한국어 화면에 위의 영어 라벨이 다시 나오면 브라우저 테스트나 단위 테스트가 실패합니다. 광고 대기 문구는 광고 ID와 동의가 있어야 나오므로 단위 테스트가 봅니다. 태그가 지금은 적어 나오지 않는 `Show all`과 `Show less`는 테스트하지 않습니다.
- 제목이 영문뿐인 글은 실패로 보지 않습니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                 | Required |
| ----------------- | ------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0007-AC-0001 | 한국어 홈, 아카이브, 프로젝트, 글 화면에 입력과 전제에 적은 영어 라벨이 없고, 영어 화면에는 영어로 있다 | yes      |
| SPEC-0007-AC-0002 | 카드와 글 화면의 읽기 시간이 한국어는 `N분 읽기`, 영어는 `N min read`로 나온다                          | yes      |
| SPEC-0007-AC-0003 | 이미지 변환 함수가 한 곳에만 있고, 기존 브라우저 흐름, 접근성, 내보내기 검사가 유지된다                 | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                 | Input         | Trust Boundary | Required When | Evidence                                                 |
| ------------------ | ----------------------------------------- | ------------- | -------------- | ------------- | -------------------------------------------------------- |
| SPEC-0007-CHK-0001 | 두 언어의 라벨과 읽기 시간이 계약과 같다  | 빌드한 `out/` | 로컬, CI       | PR 전         | `npm run test:e2e`                                       |
| SPEC-0007-CHK-0002 | 사전, 컴포넌트, 디자인 시스템 규칙이 맞다 | `src/`        | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `npm run test:unit` |
| SPEC-0007-CHK-0003 | 정적 내보내기가 유지된다                  | 빌드한 `out/` | 로컬, CI       | PR 전         | `npm run build`, `npm run verify:export`                 |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 구현하고 결과는 [Task](01.tasks/tsk-0001-localized-labels.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `requires`: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — 두 언어의 제공과 접근성 요구

### 외부 근거

외부 자료를 따르지 않습니다. 라벨의 기본값은 설치된 `@buenhyden/design-system` 3.1.0에서 확인했습니다.
