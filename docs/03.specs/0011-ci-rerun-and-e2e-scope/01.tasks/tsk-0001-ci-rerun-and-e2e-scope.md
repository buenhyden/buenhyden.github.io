---
title: "CI 재실행과 브라우저 검사의 범위 실행"
version: "0.2.1"
type: "sdlc/task"
status: "in-progress"
owner: "devops-implementer"
updated: "2026-12-25"
artifact_id: "SPEC-0011-TSK-0001"
parent_ids: ["SPEC-0011-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-25: 위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행"
---

# CI 재실행과 브라우저 검사의 범위 실행

## 문서 개요

### 목적과 독자

SPEC-0011의 실행, 증거, 수용 결정을 기록합니다. 리뷰어와 운영자가 읽습니다.

### 책임과 적용 범위

세 작업 단위의 유일한 실행 기록입니다. `dev`와 `main` 병합, 배포, 보호 설정 변경은 포함하지 않습니다.

## 내용 계약

### 입력과 전제

- 기준 커밋: `2de7ababb7` (`dev`)
- 승인: 운영자의 2026-12-25 지시 "위 계획대로 파일을 수정·생성하고, 커밋과 푸시를 거쳐 dev 대상 PR을 연 뒤, 그 PR의 본문 편집과 CI 수동 실행으로 시험까지 진행". 승인한 것은 대화로 보고한 계획이며, 이 Spec과 Plan은 그 계획을 옮겨 적은 것입니다.

### 본문과 규칙

#### Objective and Parent

[Plan](../plan.md)의 `SPEC-0011-PLAN-0001-WU-0001`, `SPEC-0011-PLAN-0001-WU-0002`, `SPEC-0011-PLAN-0001-WU-0003`을 수행해 SPEC-0011의 기준 다섯 개를 확인합니다.

#### Execution Log

##### Work Performed

- 조사: workflow, 분류기, 테스트, 문서와 최근 CI 기록을 읽고 초안을 썼습니다.
- 재실행: 본문만 고친 PR 이벤트는 모든 job을 건너뛰고, 별도의 동시 실행 묶음을 써서 진행 중인 검사를 취소하지 않습니다. 이때 집계 job은 `ci`가 아닌 이름을 씁니다. GitHub는 건너뛴 job의 이름 식을 계산하지 않아 식 그대로 보입니다.
- 브라우저 검사: 이야기 페이지의 화면 검사 24개에 `@story-matrix`를 달고 `publication/*` PR에서만 뺍니다. 91개 중 67개가 남습니다.
- Dependabot: 사이트에 영향을 주면 `dev` 대상이어도 빌드, 내보내기 검사, 브라우저 검사를 고릅니다.
- 배포 제외: 파일 세 개를 더하고, 배포를 일으키는 추적 파일이 모두 배포 전 검증을 고르는지 보는 계약 테스트를 더했습니다. 이 테스트는 고치기 전에 그 세 파일을 정확히 짚으며 실패했습니다.
- 정리: 쓰는 곳이 없던 job 출력 `pr_size`와 `risk_tier`를 지웠습니다. PR 요약 표시는 그대로입니다.

##### Blockers and Decisions

막힌 일은 없습니다.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria                                                | Work Unit                   | Method      | Input                          | Tool and Config                | Command                                                       | Exit | Result  | Location | Required | Resolves |
| -------------------------- | ------------------------------------------------------- | --------------------------- | ----------- | ------------------------------ | ------------------------------ | ------------------------------------------------------------- | ---- | ------- | -------- | -------- | -------- |
| SPEC-0011-TSK-0001-EV-0001 | SPEC-0011-AC-0002, SPEC-0011-AC-0003, SPEC-0011-AC-0004 | SPEC-0011-PLAN-0001-WU-0001 | automated   | `.github/`, `scripts/lib/git/` | node:test, ESLint, tsc, Vitest | `npm run test:workflows`, `npm run lint`, `npm run typecheck` | none | NOT_RUN | none     | true     | none     |
| SPEC-0011-TSK-0001-EV-0002 | SPEC-0011-AC-0005                                       | SPEC-0011-PLAN-0001-WU-0002 | automated   | `docs/`                        | 문서 검사기                    | `npm run validate:docs`, `validate-cross-links.mjs`           | none | NOT_RUN | none     | true     | none     |
| SPEC-0011-TSK-0001-EV-0003 | SPEC-0011-AC-0001                                       | SPEC-0011-PLAN-0001-WU-0003 | observation | 실제 PR의 본문 편집            | GitHub Actions                 | `gh pr edit`, `gh run list`, `gh run view`                    | none | NOT_RUN | none     | true     | none     |
| SPEC-0011-TSK-0001-EV-0004 | SPEC-0011-AC-0002                                       | SPEC-0011-PLAN-0001-WU-0003 | automated   | 실제 PR 브랜치의 CI 수동 실행  | GitHub Actions, Playwright     | `gh workflow run ci.yml`                                      | none | NOT_RUN | none     | true     | none     |

##### Resolution Links

아직 없습니다.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner      | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------------ | ------------- |
| SPEC-0011-AC-0001 | undecided | pending    | SPEC-0011-TSK-0001-EV-0003 | none     | none        | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0002 | undecided | pending    | SPEC-0011-TSK-0001-EV-0001 | none     | none        | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0003 | undecided | pending    | SPEC-0011-TSK-0001-EV-0001 | none     | none        | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0004 | undecided | pending    | SPEC-0011-TSK-0001-EV-0001 | none     | none        | SPEC-0011-TSK-0001 | none          |
| SPEC-0011-AC-0005 | undecided | pending    | SPEC-0011-TSK-0001-EV-0002 | none     | none        | SPEC-0011-TSK-0001 | none          |

##### Remaining Conditions

구현, 검사, 리뷰와 기준의 수용이 남아 있습니다.

#### Handoff

##### Promotion Receipt

작업을 마칠 때 이 Task가 Plan의 Promotion Map을 따라 기록합니다.

##### Next Owner

`devops-implementer`가 `SPEC-0011-PLAN-0001-WU-0002`를 이어서 합니다.

## 적용과 확인

### 적용 방법

실행한 명령과 종료 코드를 `Results`에 남기고, 실패는 지우지 않고 뒤의 `PASS` 행이 가리킵니다.

### 확인 기준

필수 기준마다 `PASS` 증거가 있고 `audit-package-coherence.mjs --check`가 통과해야 합니다.

## 관계와 출처

### 관련 문서

- `implements`: [SPEC-0011-PLAN-0001](../plan.md) — 상위 계획
- `verifies`: [SPEC-0011](../spec.md) — 상위 명세

### 외부 근거

외부 자료를 따르지 않습니다.
