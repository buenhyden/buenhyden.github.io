---
title: "Design Home and Document Form Execution"
version: "0.3.1"
type: "sdlc/task"
status: "in-progress"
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

- WU-0001 (`f2688bd7c8`): the design template, its profile and the package checks.
  The Spec of this package got its own `Design` answer, and one sentence of it now
  says from when the answer is required.
- WU-0002 (`ab74a4dcce`): `docs/02.architecture/` and its two templates are deleted;
  its 5 guide files held no design. The 6 retired rows moved to the workspace
  architecture index. CI checks the indexes of that folder instead.
- WU-0003 (`39159482fc`, `a523bc1f95`): the states of the Spec's table; 5 decision
  records moved from `accepted` to `active`. Two commits were enough, because only
  the decision records had documents to move. The transition check read every commit
  of a pull request with the last Registry and so refused the move. It now reads a
  state that the Registry no longer has with the Registry of that commit. This
  changed `scripts/validation/audit-lifecycle-transitions.mjs` and three files in
  `scripts/lib/docs/`, which the write scope of WU-0003 does not name; the scope of
  the Spec does.
- WU-0004 (`b68edfb5d7`): language, writing form and the `lifecycle` key in the
  documentation policy; the guidance of 42 templates in one language each; the write
  scope of two Roles; `WS-ADR-0006` as a `draft`.
- WU-0005 (`76e70c88cc`, `1036e02091`, `6cf02472c1`): a read-only agent that did not write the
  rules followed one change with a design and one without, from the current
  documents alone. It reported 12 findings. The 10 that this change caused are
  fixed, and its second reading found them fixed and no new contradiction. The
  sentences changed after that reading, in the last two commits, were not read again. Two findings are older
  than this change and stay open: the architect Role asks every component for
  logging, and no document says which Role owns a Plan or a Task.
- The common standard changed on 2026-12-31 while the work was going on. What
  changed agrees with the Spec. The lifecycle policy now also says that a design
  changed during the work is approved again, that every open Spec using it waits, and
  that its package leaves with the last package that uses it, or after it. The standard names a separate prefix
  for the guidance of a conditional table and a lifecycle for evaluation records;
  the Spec has neither, so this package leaves them out.

##### Blockers and Decisions

The operator approved the Spec and the Plan on 2026-12-31. Nothing blocks the
work. The common standard is read again before a push.

#### Verification Evidence

##### Results

| Evidence ID                | Criteria          | Work Unit                   | Method    | Input                                                                        | Tool and Config         | Command                                                                                                                                                  | Exit | Result  | Location                                                                                | Required | Resolves                   |
| -------------------------- | ----------------- | --------------------------- | --------- | ---------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------------------------------------------------------------------- | -------- | -------------------------- |
| SPEC-0016-TSK-0001-EV-0001 | SPEC-0016-AC-0001 | SPEC-0016-PLAN-0001-WU-0002 | automated | current documents and checks                                                 | document checks         | `npm run validate:docs`, `npm run test:unit`                                                                                                             | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0002 | SPEC-0016-AC-0002 | SPEC-0016-PLAN-0001-WU-0001 | automated | test documents                                                               | vitest                  | `npm run test:unit`                                                                                                                                      | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0003 | SPEC-0016-AC-0003 | SPEC-0016-PLAN-0001-WU-0004 | automated | templates                                                                    | vitest                  | `npm run test:unit`                                                                                                                                      | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0004 | SPEC-0016-AC-0004 | SPEC-0016-PLAN-0001-WU-0003 | automated | Registry and current documents                                               | document checks         | `npm run validate:docs`                                                                                                                                  | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0005 | SPEC-0016-AC-0005 | SPEC-0016-PLAN-0001-WU-0004 | automated | policies, Roles and generated files                                          | role checks             | `node scripts/validation/validate-agent-imports.mjs`                                                                                                     | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0006 | SPEC-0016-AC-0006 | SPEC-0016-PLAN-0001-WU-0005 | review    | changed documents only                                                       | read-only agent         | follow one change with and one without a design                                                                                                          | none | NOT_RUN | This Task                                                                               | true     | none                       |
| SPEC-0016-TSK-0001-EV-0007 | SPEC-0016-AC-0001 | SPEC-0016-PLAN-0001-WU-0002 | automated | documents, checks and CI settings, commit `6cf02472c1`                       | document checks, vitest | `npm run validate:docs`, the 10 document commands of CI, `npm run test:unit`, `npm run test:workflows`                                                   | 0    | PASS    | [ci.yml](../../../../.github/workflows/ci.yml)                                          | true     | SPEC-0016-TSK-0001-EV-0001 |
| SPEC-0016-TSK-0001-EV-0008 | SPEC-0016-AC-0002 | SPEC-0016-PLAN-0001-WU-0001 | automated | test documents, commit `6cf02472c1`                                          | vitest                  | `npm run test:unit`                                                                                                                                      | 0    | PASS    | [spec-design.unit.test.ts](../../../../tests/unit/spec-design.unit.test.ts)             | true     | SPEC-0016-TSK-0001-EV-0002 |
| SPEC-0016-TSK-0001-EV-0009 | SPEC-0016-AC-0003 | SPEC-0016-PLAN-0001-WU-0004 | automated | templates, commit `6cf02472c1`                                               | vitest                  | `npm run test:unit`                                                                                                                                      | 0    | PASS    | [document-language.unit.test.ts](../../../../tests/unit/document-language.unit.test.ts) | true     | SPEC-0016-TSK-0001-EV-0003 |
| SPEC-0016-TSK-0001-EV-0010 | SPEC-0016-AC-0004 | SPEC-0016-PLAN-0001-WU-0003 | automated | Registry, documents and every commit since `d10b91db98`, commit `6cf02472c1` | document checks, vitest | `npm run validate:docs`, `npm run test:unit`, `node scripts/validation/audit-lifecycle-transitions.mjs --range d10b91db9866d469b2999c2eaf79d119a8206546` | 0    | PASS    | [lifecycle-states.unit.test.ts](../../../../tests/unit/lifecycle-states.unit.test.ts)   | true     | SPEC-0016-TSK-0001-EV-0004 |
| SPEC-0016-TSK-0001-EV-0011 | SPEC-0016-AC-0005 | SPEC-0016-PLAN-0001-WU-0004 | automated | policies, Roles and generated files, commit `6cf02472c1`                     | role checks             | `node scripts/validation/validate-agent-imports.mjs`, `npm run test:integration`                                                                         | 0    | PASS    | [validate-agent-imports.mjs](../../../../scripts/validation/validate-agent-imports.mjs) | true     | SPEC-0016-TSK-0001-EV-0005 |
| SPEC-0016-TSK-0001-EV-0012 | SPEC-0016-AC-0006 | SPEC-0016-PLAN-0001-WU-0005 | review    | changed documents only, commit `76e70c88cc`                                  | read-only agent         | follow one change with and one without a design, twice                                                                                                   | none | PASS    | [Work Performed](#work-performed)                                                       | true     | SPEC-0016-TSK-0001-EV-0006 |

##### Resolution Links

EV-0007 to EV-0012 resolve EV-0001 to EV-0006, which recorded that no check had run.
The unit and integration tests ran in parallel shards, all with exit 0 (330 unit
tests, 37 integration tests). Lint, the type check, the format check and the
contract tests passed on the same commit. The build and the browser tests did not
run, because no file of the site changed.

#### Acceptance Decision

##### Criterion Decisions

| Criterion         | Intent    | Acceptance | Evidence                   | Decision | Accepted By | Current Owner | Reassigned To |
| ----------------- | --------- | ---------- | -------------------------- | -------- | ----------- | ------------- | ------------- |
| SPEC-0016-AC-0001 | undecided | pending    | SPEC-0016-TSK-0001-EV-0007 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0002 | undecided | pending    | SPEC-0016-TSK-0001-EV-0008 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0003 | undecided | pending    | SPEC-0016-TSK-0001-EV-0009 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0004 | undecided | pending    | SPEC-0016-TSK-0001-EV-0010 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0005 | undecided | pending    | SPEC-0016-TSK-0001-EV-0011 | none     | none        | doc-governor  | none          |
| SPEC-0016-AC-0006 | undecided | pending    | SPEC-0016-TSK-0001-EV-0012 | none     | none        | doc-governor  | none          |

##### Remaining Conditions

The operator's review of the final diff, the acceptance of six criteria, setting
`WS-ADR-0006` to `active`, and another reading of the common standard before a push. The operator owns the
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
