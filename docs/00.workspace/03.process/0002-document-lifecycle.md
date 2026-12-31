---
title: "Document Lifecycle Policy"
version: "4.5.0"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "WS-PRC-0002"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Document Lifecycle Policy

## 문서 개요

### 목적과 독자

This policy owns how a governed document in this repository is created,
maintained, completed and retired. The Registry owns profile shapes, states and
table bindings; the validators execute both.

It is written for maintainers and agents who create, update, complete,
supersede or retire documents under `docs/`.

### 책임과 적용 범위

It applies to governed documents in Stages 01, 02, 03, 05 and 90. Stage 00 and
Stage 99 stay in place as policy and shape authorities. A release is not a
document lifecycle event: tags, GitHub Releases and Pages deployment are owned
by the [Git policy](0004-git.md#release-tags), and no document state mirrors
them. Posts under `content/` follow their content contracts, not this policy.

## 내용 계약

### 입력과 전제

- `docs/99.templates/registry.json` is the only machine-readable authority for
  profile shapes, lifecycle graphs, entry states and table bindings.
- The [documentation policy](0003-documentation.md) owns identifiers and stage
  ownership; the [SDLC](0001-sdlc.md) owns phase gates and receipt shapes.

### 본문과 규칙

#### 규범 규칙 표

| Area        | Rule summary                                                                                    | Enforcement                                                                          |
| :---------- | :---------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| Creation    | Resolve one Registry profile, use its form, never reuse an ordinal a current owner holds        | `validate-document-profiles.mjs --check`, `audit-lifecycle-transitions.mjs --staged` |
| Maintenance | Follow the profile's transition graph, use the current form only, re-review changed meaning     | `audit-lifecycle-transitions.mjs --staged`, `audit-metadata-revision.mjs`            |
| Completion  | Spec owns acceptance, Plan owns work units, Task owns evidence; the final Task owns the receipt | `audit-package-coherence.mjs --check`                                                |
| Retirement  | Promote durable meaning, repoint consumers, set terminal status, record the retired row, delete | `validate-document-index-parity.mjs`, `validate-cross-links.mjs`                     |
| Archive     | No archive stage; Git history is the only copy of a removed body                                | `validate-document-profiles.mjs --check`                                             |

##### Creation

Find the existing owner before creating a document. Resolve exactly one
Registry profile and use its form. The next ordinal is one more than the
highest ordinal held by a current document or a retired row; an empty
namespace starts at `0001`. A template seeds an entry state and version; it
establishes no approval.

##### Maintenance

Metadata follows the profile's transition graph. A change of meaning to an
approved Spec, Plan or Requirement, or to an active Architecture Description,
Guide, Runbook or Policy, returns it to `in-review` and needs a new approval.
Wording and format fixes keep the current state. Update `version`, `updated`
and the affected stage README in the same change.

An approved Spec or Plan returns to `in-review` in this order:

1. The change that revises it sets the document to `in-review` and each `ready`
   or `in-progress` Task or execution item of the package to `blocked`, and
   records the awaited approval and the earlier state under
   `Blockers and Decisions`. Work stops.
2. After the approval, set the document to `approved` and each stopped Task or
   item back to its earlier state.
3. If the approval is refused, restore the approved wording and set the document
   to `approved`. Then set each stopped Task or item back to its earlier state,
   or cancel the Task. Cancelling moves its required criteria to another Task of
   the package, so a package's only Task needs a new one first.

<!-- DIAGRAM:START id="approved-document-revision" type="state"
mermaid:
flowchart LR
  approved["approved<br/>Spec or Plan"] ==>|NEW MEANING| review["in-review<br/>awaits approval"]
  review ==>|REVIEW ENDS| approved
  open["ready, in-progress<br/>Task or item"] ==>|WORK STOPS| blocked["blocked<br/>earlier state recorded"]
  blocked ==>|WORK RESUMES| open
  blocked -.->|IF REFUSED| cancelled["cancelled<br/>criteria moved first"]
-->

![State diagram: a change of meaning moves an approved document to in-review and blocks its open work; when the review ends the document is approved again and the work resumes or, after a refusal, may be cancelled](../assets/approved-document-revision.svg)

<!-- DIAGRAM:END -->

The upper row is the document and the lower row its open work. They change
together: work stops when the review starts and resumes only after it ends, with
the new wording approved or the earlier wording restored.

A criterion whose meaning changed needs new evidence and a new acceptance. An
open Task sets the criterion's `Acceptance` back to `pending`; the row of a
`completed` Task stays as recorded and a later Task takes the criterion over. A
Task that receives a criterion, here or by a cancellation, needs a Plan work unit
that assigns the criterion to it. A package whose final Task is `completed` is
not reopened: a changed meaning starts a new Spec.

An active guide, runbook or operations policy unchanged for more than 180 days
is listed by `audit-metadata-revision.mjs` in report mode; its owner confirms
it with an edit or retires it.

##### Current form only

Stages 01, 02 and 03 use the form the current Registry binds. A form change
updates its readers and writers in the same change; committed evidence rows are
never rewritten to match a new form.

#### 상태 전이 및 승인 절차

##### Completion

The Spec owns observable acceptance, the Plan owns future work units and the
Task owns actual execution evidence. NOT_RUN is not PASS, NOT_APPLICABLE cannot
waive a required criterion, and missing evidence or a failed required check
blocks closeout. A checkbox is a drafting aid, not a completion record.

The final Task, with the highest Task ordinal in the package, owns the
promotion receipt defined in [SDLC](0001-sdlc.md#working-rules). Cancellation
needs a recorded decision row and must not leave a required criterion uncovered.

##### Task execution source

A single-work Task authors its frontmatter status; a multi-item Task authors
the rows of its Execution Items table and no frontmatter status. A Task or item
under a `draft` Spec or Plan cannot be `ready`, `in-progress`, `blocked` or
`completed`. The same holds under a first review, before any approval. Under an
approved one that is back in `in-review` it cannot be `ready` or `in-progress`;
`blocked` marks stopped work, and `completed` only work finished before that
review, never the final Task. The checks read one revision, so they do not see
work completed during a review, whether an approval came first, or an acceptance
older than a changed criterion; the review of the change does. A `completed`
Task records finished execution, not acceptance; acceptance is its Criterion
Acceptance row. Package progress is a view derived from Tasks and is never
written into the Spec or Plan.

##### Incident time

Incident occurrence and resolution use the Registry's offset `date-time`.
Resolution cannot precede occurrence, and no midnight or timezone is invented.

##### Retirement

A document leaves its stage when it is completed, superseded, cancelled or
retired and no current work depends on its body. The order is fixed:

1. Move each durable meaning to its current owner.
2. Point current consumers at that owner.
3. Set the terminal status the profile allows. When the body is deleted in the
   same change, the row of step 4 records that status instead.
4. Add a row to the `Retired Documents` list of the stage README: the
   identifier, what it established and its current owner.
5. Delete the body.

A current document names a removed document by its identifier and current
owner, never by a link. No current rule may need the removed body, the row or
Git history to be understood. The first retirement in this repository was
SPEC-0002, on 2026-12-16.

##### Architecture promotion

`docs/02.architecture/` holds only designs that are not implemented yet;
`docs/00.workspace/02.architecture/` holds only the structure that exists. A
design moves when the Spec that implements it closes, and that Spec does not
close before it. A partly implemented design moves in part and keeps the rest; a
dropped design is removed, leaving at most its rejected choice.

A statement moves only when all three answers are yes: the current code or
settings confirm it, a reader who does not know it would make a wrong change,
and no other durable document or executable source already states it. Check it
against the implementation, never against the document's status.

| Content in `docs/02.architecture/`                                       | Where it goes                                                                                        |
| :----------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| Components, boundaries, dependency directions, main flows                | The baseline description (`WS-AD-####`) of that subject; edit it instead of adding another           |
| A decision in force                                                      | One row of the description's `Decisions in force` table, together with the exceptions the code makes |
| A decision whose reason does not fit one row and that is hard to reverse | A new `WS-ADR-####`                                                                                  |
| Product purpose, visual rules, site or taxonomy values, operating steps  | `PRODUCT.md`, `DESIGN.md`, `config/{site,taxonomy,schemas}/` or `docs/05.operations/`                |
| Requirement mapping, review history, work records, superseded text       | Nowhere; Git history keeps them                                                                      |

The move, the repointed consumers, the `Retired Documents` row and the deletion
are one pull request, so no fact has two owners. Someone other than its author
compares the removed bodies with the new text before the merge. A `PROD-`
number is never used again.

#### 예외 처리 및 만료 규칙

This repository keeps no archive stage. A removed body survives only in Git
history, which is provenance and best-effort recovery, never a rule source.
One-off `.workspace/` material is deleted when its task ends.

## 적용과 확인

### 적용 방법

1. Resolve the document's profile in `docs/99.templates/registry.json` before
   creating, editing, transitioning or retiring a governed file.
2. Update `version`, `updated` and the stage README in the same change as any
   lifecycle transition.
3. Run the checks below before committing.

### 확인 기준

```bash
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/audit-metadata-revision.mjs
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

- `requires`: [Documentation policy](0003-documentation.md) — owns identifiers and stage ownership.
- `requires`: [SDLC](0001-sdlc.md) — owns phase gates, the promotion receipt and cancellation decisions.
- `requires`: [Document Registry](../../99.templates/registry.json) — the machine-readable authority for profile shapes and lifecycle graphs.
- `related`: [Registry-Driven Document Governance Architecture](../02.architecture/01.descriptions/0003-document-governance-and-registry.md) — component view of the Stage 99 validation and retirement pipeline.
- `related`: [Registry-Enforced Single-Form Document Governance Without an Archive Stage](../02.architecture/02.decisions/0002-registry-enforced-governance-without-archive.md) — ADR recording single-form and Git-history-only retirement rationale.

### 외부 근거

No external lifecycle standard overrides this repository contract; its state
machines are enforced by the validators in `scripts/validation/`.
