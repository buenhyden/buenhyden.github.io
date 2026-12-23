---
title: "글 페이지의 정적 HTML 계획"
version: "1.0.0"
type: "sdlc/plan"
status: "approved"
owner: "architect"
updated: "2026-12-24"
artifact_id: "SPEC-0005-PLAN-0001"
parent_ids: ["SPEC-0005"]
layer: "specs"
scope:
  subject: "blog"
  layer: "product"
adoption: "Operator request on 2026-12-24: 글 페이지의 제목과 본문이 정적 HTML에 들어가도록 고치고, 이를 확인하는 검사를 추가; approved by the operator on 2026-12-24"
---

# 글 페이지의 정적 HTML 계획

## 문서 개요

### 목적과 독자

[SPEC-0005](spec.md)를 구현하고 확인하는 순서입니다. 구현자와 리뷰어가 읽습니다.

### 책임과 적용 범위

작업 단위, 검사, 되돌리는 방법, 의미를 옮길 문서를 정합니다. 실행 결과는 Task가 소유합니다.

## 내용 계약

### 입력과 전제

`dev`의 `86f2bf03a7` 위에서 작업합니다. 운영자의 2026-12-24 요청이 로컬 수정과 검증의 근거이며,
커밋, push, 병합은 따로 승인받습니다.

### 본문과 규칙

#### Overview

##### Constraints

새 의존성은 넣지 않습니다. 글 HTML이 본문만큼 커집니다. 되돌릴 수 없는 변경은 없습니다.

#### Dependencies

##### Shared Resources

없습니다. 같은 파일을 고치는 열린 PR이 없습니다.

#### Work Breakdown

##### Work Units

| Work Unit                   | Outcome                                                     | Depends On                  | Owner                                                        | Write Scope                                                                                         | Acceptance                                              | Checks                                                                                   |
| --------------------------- | ----------------------------------------------------------- | --------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| SPEC-0005-PLAN-0001-WU-0001 | 내보내기 검사와 테스트를 먼저 넣고, 글을 정적 HTML에 넣는다 | none                        | [SPEC-0005-TSK-0001](01.tasks/tsk-0001-entry-static-html.md) | `src/components/EntryReaderView.tsx`, `src/app/[locale]/entries/**`, `scripts/audit/**`, `tests/**` | SPEC-0005-AC-0001, SPEC-0005-AC-0002, SPEC-0005-AC-0003 | SPEC-0005-PLAN-0001-CHK-0001, SPEC-0005-PLAN-0001-CHK-0002, SPEC-0005-PLAN-0001-CHK-0003 |
| SPEC-0005-PLAN-0001-WU-0002 | 구현 가이드가 이 규칙과 검사를 설명한다                     | SPEC-0005-PLAN-0001-WU-0001 | [SPEC-0005-TSK-0001](01.tasks/tsk-0001-entry-static-html.md) | `docs/03.specs/**`, `docs/05.operations/**`                                                         | SPEC-0005-AC-0004                                       | SPEC-0005-PLAN-0001-CHK-0004                                                             |

##### Dependency Edges

검사를 먼저 넣어 고치기 전 빌드에서 실패하는 것을 확인한 뒤 화면을 고칩니다. 되돌릴 때는 커밋을 revert하고
다시 빌드합니다. 화면만 되돌리면 내보내기 검사가 배포를 막으므로 검사와 함께 되돌립니다.

#### Verification Plan

##### Selected Checks

| Check ID                     | Guarantee                                | Input                | Trust Boundary | Required When  | Evidence                                            |
| ---------------------------- | ---------------------------------------- | -------------------- | -------------- | -------------- | --------------------------------------------------- |
| SPEC-0005-PLAN-0001-CHK-0001 | 모든 글의 정적 HTML에 제목과 본문이 있다 | `./out/`             | 로컬, CI       | PR 전, 배포 전 | `npm run build`, `npm run verify:export`            |
| SPEC-0005-PLAN-0001-CHK-0002 | 검사가 빠진 내용을 실제로 잡는다         | `tests/integration/` | 로컬, CI       | PR 전          | `npm run test:integration`                          |
| SPEC-0005-PLAN-0001-CHK-0003 | 브라우저 동작과 접근성이 유지된다        | `./out/`             | 로컬, CI       | PR 전          | `npm run test:e2e`                                  |
| SPEC-0005-PLAN-0001-CHK-0004 | 문서 형식과 링크가 맞다                  | `docs/`              | 로컬, CI       | PR 전          | `npm run validate:docs`, `validate-cross-links.mjs` |

##### Evidence Plan

모든 검사를 PR 전에 로컬에서 실행합니다. `lint`, `typecheck`, `test:unit`도 함께 실행합니다. `dev` 대상 PR의 CI는
내보내기와 E2E를 건너뛰므로, 두 검사는 로컬 결과와 `main` 승격 PR의 CI로 확인합니다.

#### Promotion Map

##### Durable Owners

| Meaning                                                         | Owner                                                                                     | Verification            |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------- |
| 글은 정적 HTML만으로 읽을 수 있어야 하고 내보내기 검사가 지킨다 | [GDE-0002](../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) | `npm run validate:docs` |

##### Consumer Updates

`src/`의 구현자와 리뷰어가 GDE-0002를 읽습니다. 옮긴 결과는 Task의 Promotion Receipt에 기록합니다.

## 적용과 확인

### 적용 방법

`WU-0001`, `WU-0002` 순서로 진행합니다.

### 확인 기준

선택한 검사가 모두 종료 코드 `0`이고 결과가 Task에 있어야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0005](spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
