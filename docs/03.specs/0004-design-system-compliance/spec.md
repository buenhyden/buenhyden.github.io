---
title: "디자인 시스템 구현 준수"
version: "1.0.0"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0004"
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-23: 디자인 시스템의 구현 내용을 준수; approved by the operator on 2026-12-24"
---

# 디자인 시스템 구현 준수

## 문서 개요

### 목적과 독자

사이트가 직접 만든 UI를 `@buenhyden/design-system` 3.1.0의 부품과 토큰으로 바꾸는 변경의
동작 계약과 수용 기준입니다. 구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

`src/app`, `src/components`, `src/i18n`의 화면 부품, 스타일, 문구와 이를 지키는 검사가 대상입니다.
주소, 콘텐츠, 두 언어, 저장 키, 광고 동의 정책, 패키지 버전은 바꾸지 않습니다. 패키지 자체의
수정은 `hy.design-system` 저장소의 일입니다.

## 내용 계약

### 입력과 전제

- 두 패키지 3.1.0이 설치되어 있어야 합니다. 이 버전 갱신은 별도 PR이 맡습니다.
- 패키지의 `ai-context/llms.txt`가 금지 항목과 설정 규칙을 정합니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

디자인 시스템을 사이트 UI의 유일한 출처로 만들고, 그 상태를 린트가 지키게 합니다.
시각 계약은 `DESIGN.md`가, 제품 요구는
[REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md)이 소유합니다. 이 변경은 `DESIGN.md`의 1절과 2절을 고칩니다.

#### Behavior Contract

##### Inputs and Outputs

- 글 화면은 `ReadingToolbar`와 `ArticleProse`를 씁니다. 글자 크기는 기존 `localStorage` 키에 저장되고 다시 열어도 유지됩니다.
- 모든 마크다운 본문은 `ArticleProse`가 그립니다. 코드 블록에는 복사 버튼이, 그림에는 확대 기능이 붙습니다.
- 프로필 하위 메뉴는 `SectionSubNav`, 버튼은 `ActionButton`, 광고 동의는 `CheckboxField`를 씁니다.
- 페이지 기본값은 `site-base.css`에서 오고 `globals.css`는 import만 가집니다.
- 사이트가 꾸미는 작은 글자는 `ink` 계열 토큰을 쓰고, 여기서 강조색과 분류색은 아이콘, 테두리, 옅은 배경에만 씁니다. 본문 링크는 패키지 `prose.css`가 분류색으로 그립니다.
- 프로필 하위 메뉴는 휴대폰에서도 줄을 바꿔 네 항목을 모두 보여 줍니다.
- 광고 동의 안내문은 체크박스 라벨 밖에 있어, 안내문을 눌러도 동의가 켜지지 않습니다.
- 링크 복사는 주소의 `#` 뒤(글 안의 위치)를 빼고 글 주소만 복사합니다.
- `<html>`에 `data-scroll-behavior="smooth"`가 있고 브라우저 테마 색은 토큰의 `canvas` 값입니다.

##### Failure Behavior

- 직접 만든 컨트롤, 고정 색상, 임의 크기 값이 `src/`에 들어오면 `npm run lint`가 실패합니다.
- 링크 복사가 거부되면 실패 문구를 보여 줍니다.
- 본문 링크의 `learning`(3.21~3.62)과 `travel`(3.74~4.22) 색은 라이트 모드에서 명암비 4.5에 못 미칩니다. 패키지 토큰이 원인이므로 여기서 덮어쓰지 않고 `buenhyden/hy.design-system#98`에 전달했습니다. axe의 명암비 검사만 `learning` 본문 링크를 제외하고, `travel` 글은 아직 없어 검사 경로에도 없습니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                            | Required |
| ----------------- | -------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0004-AC-0001 | `hy-ds-guard`가 위반 0건으로 통과하고 `npm run lint`가 이를 실행한다                               | yes      |
| SPEC-0004-AC-0002 | 글자 크기 선택, 광고 동의, 정적 내보내기와 기존 브라우저 흐름이 그대로 동작한다                    | yes      |
| SPEC-0004-AC-0003 | axe 검사 경로 9개에서, 명암비 검사가 제외한 `learning` 본문 링크 밖에 critical·serious 위반이 없다 | yes      |
| SPEC-0004-AC-0004 | `DESIGN.md`와 GDE-0001이 바뀐 부품, 스타일 순서, 검사, 갱신 절차를 설명한다                        | yes      |

##### Verification Strategy

| Check ID           | Guarantee                            | Input                  | Trust Boundary | Required When | Evidence                                            |
| ------------------ | ------------------------------------ | ---------------------- | -------------- | ------------- | --------------------------------------------------- |
| SPEC-0004-CHK-0001 | 금지된 UI가 소스에 없다              | `src/`, `package.json` | 로컬, CI       | 커밋과 PR 전  | `npm run lint`                                      |
| SPEC-0004-CHK-0002 | 타입, 단위 동작, 내보내기가 유지된다 | 전체 작업 트리         | 로컬, CI       | PR 전         | `typecheck`, `test:unit`, `build`, `verify:export`  |
| SPEC-0004-CHK-0003 | 브라우저 동작과 접근성이 유지된다    | `./out/`               | 로컬 브라우저  | PR 전         | `npm run test:e2e`                                  |
| SPEC-0004-CHK-0004 | 문서 형식과 링크가 맞다              | `docs/`, `DESIGN.md`   | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs` |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 구현하고 결과는 [Task](01.tasks/tsk-0001-design-system-compliance.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `defines`: [DESIGN.md](../../../DESIGN.md) — 시각 계약
- `requires`: [REQ-0006](../../01.requirements/0006-full-blog-redesign-ia.md) — 제품 요구
- `operates`: [GDE-0001](../../05.operations/01.guides/0001-design-system-usage.md) — 디자인 시스템 사용 절차

### 외부 근거

설치된 `@buenhyden/design-system` 3.1.0의 `dist/ai-context/llms.txt`를 구현 규칙의 근거로 썼습니다.
