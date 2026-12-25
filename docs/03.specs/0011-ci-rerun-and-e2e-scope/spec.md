---
title: "CI 재실행과 브라우저 검사의 범위"
version: "1.1.2"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-25"
artifact_id: "SPEC-0011"
layer: "specs"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-25: 위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행; revision approved on 2026-12-25: 동의 (review records in pull request comments)"
---

# CI 재실행과 브라우저 검사의 범위

## 문서 개요

### 목적과 독자

PR 검사가 결과를 바꿀 수 없는 때에 다시 돌지 않게 하고, 빠져 있던 검사를 채우는 변경의 동작 계약과 수용 기준입니다.
구현자, 리뷰어, 운영자가 읽습니다.

### 책임과 적용 범위

대상은 PR 검사 workflow, Pages 배포의 제외 경로, 변경 분류기, 이야기 페이지의 브라우저 검사, PR 템플릿과 이를 설명하는 문서입니다.
브랜치 모델, 병합 방식, 보호 규칙, 필수 검사의 이름(`ci`, `validate`), 배포 절차는 바꾸지 않습니다.

## 내용 계약

### 입력과 전제

- 리뷰한 커밋과 결과를 PR 본문에 적는 것이 절차였습니다. 본문을 고칠 때마다 전체 CI가 다시 돌고, 진행 중인 실행도 취소됩니다. 최근 CI 104회 중 38회가 본문 편집으로 시작한 것으로 추정합니다.
- 브라우저 검사 91개의 시간 합계 약 365초 중 284초를 이야기 페이지의 화면 검사 24개가 씁니다. 글은 이 페이지의 메뉴에 있는 글 수만 바꾸고 장면은 바꾸지 않으므로, 발행 PR에서는 결과가 달라지지 않습니다.
- 배포 workflow가 건너뛰지 않는 파일 중 세 개는 `main` 대상 PR에서 빌드와 브라우저 검사를 거치지 않습니다.
- Dependabot PR은 `dev`로 들어오며 빌드를 거치지 않습니다. 품질 정책은 의존성 변경에 빌드와 내보내기 검사를 요구합니다.
- 본문 편집에서 CI를 건너뛰는 방법은 쓸 수 없습니다. PR #212에서 시험하니 `ci`가 성공한 뒤에도 본문을 고치면 병합이 막혔습니다.
- PR 댓글은 이 저장소의 어떤 workflow도 실행하지 않습니다.

### 본문과 규칙

#### Overview

Persistence: flow-forward-with-history. 오래 남을 의미는 완료 전에 현재 소유 문서로 옮깁니다.

##### Goal

검사마다 결과를 바꿀 수 있는 변경에서만 돌게 하고, 배포되는 변경은 배포 전에 반드시 빌드와 브라우저 검사를 거치게 합니다.
단계별 배치는 [WS-QUA-0002](../../00.workspace/04.quality/0002-quality.md)가 소유합니다.

#### Behavior Contract

##### Inputs and Outputs

- PR을 연 뒤의 리뷰 결과와 추가 검증은 본문을 고치지 않고 PR 댓글에 남깁니다. 댓글은 검사를 실행하거나 취소하지 않습니다.
- 제목, 대상 브랜치, 본문을 고치면 지금처럼 전체를 다시 실행합니다.
- `publication/*` PR의 브라우저 검사에서는 이야기 페이지의 화면 검사 24개를 뺍니다. 승격, `hotfix/*`, 수동 실행에서는 모두 실행합니다.
- 사이트에 영향을 주는 Dependabot PR은 대상이 `dev`여도 빌드, 내보내기 검사, 브라우저 검사를 실행합니다.
- 저장소의 모든 추적 파일은 배포를 일으키면 배포 전 검증도 일으킵니다.
- Low 등급의 PR은 본문에 "자가 점검"만 적습니다. Medium과 High는 리뷰어와 리뷰한 커밋을 댓글에 적고, 병합 직전에 확인합니다.

##### Failure Behavior

- 공개 저장소의 PR에는 누구나 댓글을 달 수 있습니다. 저장소 소유자 계정의 댓글만 리뷰 기록으로 봅니다.
- 분류기가 실패하면 `ci`도 실패합니다.
- 이름을 `publication/*`로 붙인 PR이 글과 이미지, 분류 밖의 파일을 바꾸면 경로 검사에서 실패합니다. 줄인 브라우저 검사로 다른 변경을 통과시킬 수 없습니다.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                                | Required |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0011-AC-0001 | 실제 PR에 리뷰 기록을 댓글로 남기면 새 실행이 생기지 않고, `ci`의 결과와 병합 상태가 그대로 남으며, 템플릿과 절차가 이 방식을 안내한다 | yes      |
| SPEC-0011-AC-0002 | 발행 PR의 브라우저 검사는 화면 검사 24개를 빼고, 다른 `main` 대상 PR과 수동 실행은 전부 실행한다                                       | yes      |
| SPEC-0011-AC-0003 | 배포를 일으키는 추적 파일이 모두 배포 전 검증을 일으키며, 어긋나면 계약 테스트가 실패한다                                              | yes      |
| SPEC-0011-AC-0004 | 사이트에 영향을 주는 Dependabot PR이 빌드, 내보내기 검사, 브라우저 검사를 고른다                                                       | yes      |
| SPEC-0011-AC-0005 | 품질 정책, 검증과 Git 절차, 리뷰 가이드, PR 템플릿이 실제 동작과 같다                                                                  | yes      |

##### Verification Strategy

| Check ID           | Guarantee                                                      | Input                       | Trust Boundary | Required When | Evidence                                            |
| ------------------ | -------------------------------------------------------------- | --------------------------- | -------------- | ------------- | --------------------------------------------------- |
| SPEC-0011-CHK-0001 | workflow의 조건과 이름, 배포 제외 경로가 계약과 같다           | `.github/`                  | 로컬, CI       | PR 전         | `npm run test:workflows`                            |
| SPEC-0011-CHK-0002 | 분류기와 테스트 코드가 규칙을 지킨다                           | `scripts/lib/git/`, `tests` | 로컬, CI       | PR 전         | `npm run lint`, `npm run typecheck`, `test:unit`    |
| SPEC-0011-CHK-0003 | 리뷰 댓글이 필수 검사를 바꾸지 않고, 전체 브라우저 검사가 돈다 | 실제 PR                     | GitHub         | PR 뒤         | `gh run list`, `gh run view`, `gh workflow run`     |
| SPEC-0011-CHK-0004 | 문서 형식과 링크가 맞다                                        | `docs/`                     | 로컬, CI       | PR 전         | `npm run validate:docs`, `validate-cross-links.mjs` |

## 적용과 확인

### 적용 방법

[Plan](plan.md)의 작업 단위로 구현하고 결과는 [Task](01.tasks/tsk-0001-ci-rerun-and-e2e-scope.md)에 기록합니다.

### 확인 기준

필수 기준마다 Task에 `PASS` 증거가 있어야 합니다. 수용은 운영자가 결정합니다.

## 관계와 출처

### 관련 문서

- `requires`: [WS-QUA-0002](../../00.workspace/04.quality/0002-quality.md) — 단계별 검사 배치와 리뷰 등급
- `requires`: [WS-PRC-0004](../../00.workspace/03.process/0004-git.md) — 브랜치 역할과 필수 검사

### 외부 근거

외부 자료를 따르지 않습니다. 본문 편집과 병합 상태의 관계는 PR #212에서 관찰했으며 Task에 기록했습니다.
