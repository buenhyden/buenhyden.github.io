---
title: "Design Home and Document Form Execution"
version: "0.2.0"
type: "sdlc/task"
status: "ready"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "SPEC-0016-TSK-0001"
parent_ids: ["SPEC-0016-PLAN-0001"]
layer: "specs"
lifecycle: "active"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Approved by the operator on 2026-12-31: SPEC-0016의 Spec과 Plan을 승인된 것으로 기록하고, Plan에 적힌 파일 삭제를 포함해 그 내용대로 로컬 브랜치 docs/design-home에서 고치고 커밋"
---

# Design Home and Document Form Execution

## 문서 개요

### 목적과 독자

Records the execution, evidence and acceptance decisions of SPEC-0016 for the
reviewer and the operator.

### 책임과 적용 범위

The only execution record of the five work units. Merging into `main` and
deployment are outside it.

## 내용 계약

### 입력과 전제

- Base commit: `d10b91db98` (`dev`)
- Approval: the operator's instruction of 2026-12-31, "SPEC-0016의 Spec과 Plan을 승인된 것으로 기록하고, Plan에 적힌 파일 삭제를 포함해 그 내용대로 로컬 브랜치 docs/design-home에서 고치고 커밋". It includes the
  deletions the Plan names. It does not include a push or a pull request.

### 본문과 규칙

#### Objective and Parent

Carry out the five work units of the [Plan](../plan.md) and check the six
criteria of SPEC-0016.

#### Execution Log

##### Work Performed

- Counted what the change touches, read-only: 5 guide files and 6 retired rows in
  `docs/02.architecture/`, 38 other files that name the folder or its numbers,
  451 guidance comments in 46 template files, 5 decision records in `accepted`,
  and 17 documents whose language will change.
- Before the first unit the common standard was read again. Its text had not
  changed. Three questions about it are open: the heading level of `Design`, how a
  Spec names a design of another package, and what happens to the unbuilt part of a
  design. This package puts `Design` under `Overview`, names such a design by its ID
  only, and writes the unbuilt part into the next package.

##### Blockers and Decisions

The operator approved the Spec and the Plan on 2026-12-31. Nothing blocks the
work. The common standard is read again before a push.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                               | Tool and Config | Command                                              | Exit | Result  | Location  | Required | Resolves |
| -------------------------- | ----------------- | --------------------------- | --------- | ----------------------------------- | --------------- | ---------------------------------------------------- | ---- | ------- | --------- | -------- | -------- |
| SPEC-0016-TSK-0001-EV-0001 | SPEC-0016-AC-0001 | SPEC-0016-PLAN-0001-WU-0002 | automated | current documents and checks        | document checks | `npm run validate:docs`, `npm run test:unit`         | none | NOT_RUN | This Task | true     | none     |
| SPEC-0016-TSK-0001-EV-0002 | SPEC-0016-AC-0002 | SPEC-0016-PLAN-0001-WU-0001 | automated | test documents                      | vitest          | `npm run test:unit`                                  | none | NOT_RUN | This Task | true     | none     |
| SPEC-0016-TSK-0001-EV-0003 | SPEC-0016-AC-0003 | SPEC-0016-PLAN-0001-WU-0004 | automated | templates                           | vitest          | `npm run test:unit`                                  | none | NOT_RUN | This Task | true     | none     |
| SPEC-0016-TSK-0001-EV-0004 | SPEC-0016-AC-0004 | SPEC-0016-PLAN-0001-WU-0003 | automated | Registry and current documents      | document checks | `npm run validate:docs`                              | none | NOT_RUN | This Task | true     | none     |
| SPEC-0016-TSK-0001-EV-0005 | SPEC-0016-AC-0005 | SPEC-0016-PLAN-0001-WU-0004 | automated | policies, Roles and generated files | role checks     | `node scripts/validation/validate-agent-imports.mjs` | none | NOT_RUN | This Task | true     | none     |
| SPEC-0016-TSK-0001-EV-0006 | SPEC-0016-AC-0006 | SPEC-0016-PLAN-0001-WU-0005 | review    | changed documents only              | read-only agent | follow one change with and one without a design      | none | NOT_RUN | This Task | true     | none     |

##### Resolution Links

No check has run yet, so there is no failure to resolve.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------- | ------------- |
| SPEC-0016-AC-0001 | undecided | pending    | SPEC-0016-TSK-0001-EV-0001 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0002 | undecided | pending    | SPEC-0016-TSK-0001-EV-0002 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0003 | undecided | pending    | SPEC-0016-TSK-0001-EV-0003 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0004 | undecided | pending    | SPEC-0016-TSK-0001-EV-0004 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0005 | undecided | pending    | SPEC-0016-TSK-0001-EV-0005 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0006 | undecided | pending    | SPEC-0016-TSK-0001-EV-0006 | none     | none        | doc-governor  | none          |

##### Remaining Conditions

The work itself, the operator's review of the final diff and the acceptance of
six criteria. The operator owns the
approvals; `doc-governor` owns the work.

#### Handoff

##### Promotion Receipt

This is the final Task of the package. It closes the Plan's Promotion Map here
when the work is complete.

##### Next Owner

`doc-governor` carries out the work units and shows the operator the changed
rules before a push.

## 적용과 확인

### 적용 방법

Record what ran and its result here when a work unit ends.

### 확인 기준

`completed` means that the execution ended. The rows of Criterion Decisions
record the acceptance.

## 관계와 출처

### 관련 문서

- `implements`: [Plan](../plan.md) — work units and checks
- `verifies`: [SPEC-0016](../spec.md) — acceptance criteria

### 외부 근거

No external source applies.
