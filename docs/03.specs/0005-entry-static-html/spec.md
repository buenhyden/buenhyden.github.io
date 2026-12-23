---
title: "글 페이지의 정적 HTML"
version: "1.0.1"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0005"
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 글 페이지의 제목과 본문이 정적 HTML에 들어가도록 고치고, 이를 확인하는 검사를 추가; approved by the operator on 2026-12-24"
---

# 글 페이지의 정적 HTML

## 문서 개요

### 목적과 독자

글 페이지의 제목과 본문을 정적 HTML에 넣고, 다시 빠지면 배포 전에 막는 변경의 동작 계약과 수용
기준입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

글 페이지(`/{ko,en}/entries/<slug>/`)의 렌더링, 내보내기 검사와 그 테스트가 대상입니다. 주소, 콘텐츠,
화면 모양, 저장 키, 메타데이터, JSON-LD는 바꾸지 않습니다. 웹 글꼴 때문에 생기는 화면 밀림과 다른
화면의 렌더링은 범위 밖입니다.

## 내용 계약

### 입력과 전제

- 사이트는 런타임 서버 없이 `next build`가 만든 `./out/`만 배포합니다.
- 고치기 전에는 글 8개(언어별 4개)의 정적 HTML에 `h1`과 본문이 없었습니다. 글 화면 전체가
  `useSearchParams()`를 감싼 `<Suspense fallback={null}>` 안에 있어 빌드 때 비워졌기 때문입니다.
  운영 사이트에서도 같은 상태를 확인했습니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

JavaScript가 실행되기 전에도 글을 읽을 수 있게 하고, 내보내기 검사가 그 상태를 지키게 합니다.
정적 내보내기와 `?from=` 이동에 대한 제품 요구는
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)이 소유합니다. `DESIGN.md`는 바뀌지 않습니다.

#### Behavior Contract

##### Inputs and Outputs

- 글마다 정적 HTML에 내용이 있는 `h1` 하나와 본문 전체가 들어 있습니다.
- 정적 HTML의 뒤로 가기와 이전/다음 글 링크는 그 글의 주제를 기준으로 합니다. 화면이 뜬 뒤 주소의 `?from=` 값이 있으면 그 목록 기준으로 바뀝니다.
- `?from=` 값을 읽는 부분만 `<Suspense>` 안에 두며, 그 부분은 아무것도 그리지 않습니다.
- `verify:export`는 글마다 내용이 있는 `h1` 하나와 본문 영역의 글자가 있는지 확인합니다. 본문 전체가 원고와 같은지는 비교하지 않습니다. 스크립트 안에 데이터로만 있거나 React가 숨겨 둔 내용, 본문 영역 밖의 글자는 세지 않습니다.

##### Failure Behavior

- 글의 제목이나 본문이 정적 HTML에 없으면 `npm run verify:export`가 파일 이름을 알리고 실패합니다. 배포 workflow도 이 검사를 실행하므로 배포가 멈춥니다.
- 글자 크기를 바꿔 둔 독자에게는 글이 기본 크기로 먼저 보인 뒤 저장한 크기로 바뀝니다. 정적 HTML은 독자의 저장값을 알 수 없습니다. 전에는 그동안 빈 화면이었습니다.
- `?from=all`처럼 주제와 다른 목록에서 온 독자에게는 이동 링크가 화면이 뜬 직후 한 번 바뀝니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                               | Required |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0005-AC-0001 | 두 언어의 모든 글이 정적 HTML에 `h1` 하나와 본문을 가지며, JavaScript를 꺼도 글이 보인다                              | yes      |
| SPEC-0005-AC-0002 | 제목이나 본문이 빠지거나, 비었거나, 스크립트나 숨은 영역에만 있으면 `verify:export`가 실패한다                        | yes      |
| SPEC-0005-AC-0003 | `?from=`에 따른 이동 링크, 저장한 글자 크기, 기존 브라우저 흐름과 접근성 검사가 그대로 통과한다                       | yes      |
| SPEC-0005-AC-0004 | [GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md)가 이 규칙과 검사를 설명한다 | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                | Input                | Trust Boundary | Required When  | Evidence                                            |
| ------------------ | ---------------------------------------- | -------------------- | -------------- | -------------- | --------------------------------------------------- |
| SPEC-0005-CHK-0001 | 모든 글의 정적 HTML에 제목과 본문이 있다 | `./out/`             | 로컬, CI       | PR 전, 배포 전 | `npm run build`, `npm run verify:export`            |
| SPEC-0005-CHK-0002 | 검사가 빠진 내용을 실제로 잡는다         | `tests/integration/` | 로컬, CI       | PR 전          | `npm run test:integration`                          |
| SPEC-0005-CHK-0003 | 브라우저 동작과 접근성이 유지된다        | `./out/`             | 로컬, CI       | PR 전          | `npm run test:e2e`                                  |
| SPEC-0005-CHK-0004 | 문서 형식과 링크가 맞다                  | `docs/`              | 로컬, CI       | PR 전          | `npm run validate:docs`, `validate-cross-links.mjs` |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 구현하고 결과는 [Task](01.tasks/tsk-0001-entry-static-html.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `requires`: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — 정적 내보내기(IF-0001)와 `?from=` 이동(FR-0009) 요구
- `operates`: [GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) — 정적 내보내기 구현과 검증 절차

### 외부 근거

외부 자료를 따르지 않습니다. 원인과 결과는 이 저장소의 빌드 산출물에서 확인했습니다.
