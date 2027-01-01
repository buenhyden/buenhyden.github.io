---
title: "Documentation Governance Policy"
version: "3.11.0"
type: "governance/workspace-process-policy"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
artifact_id: "WS-PRC-0003"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "operator Stage 00 migration approval (2026-12-14)"
---

# Documentation Governance Policy

## 문서 개요

### 목적과 독자

This policy governs document authority, placement, identity, language,
cross-links and the handoff to the Stage 99 profiles in this repository. It is
written for maintainers and agents who author or review documents under
`docs/`, `.agents/` and the provider roots.

### 책임과 적용 범위

The owning stage defines a document's meaning. `docs/99.templates/registry.json`
is the only machine authority for path matching, profile identity,
frontmatter, required sections, lifecycle values and scaffold selection.

Governance is the set of workspace policies under `docs/00.workspace/` and the
agent policies under `.agents/governance/`. Each meaning has one authored
source; other files cite it or are generated from it. This repository's
governance started from a one-time copy and is now maintained here alone: no
other repository authors or synchronizes it.

## 내용 계약

### 입력과 전제

The inputs are the current request, the changed files and the owners linked
below.

### 본문과 규칙

#### 규범 규칙 표

##### Common Contract Adoption

A shared contract is adopted here only when its version is applied to this
repository's producers and consumers and a check verifies them. A local
difference is an exception only with its condition, owner, check and end.

| Contract                       | Authored here                                                     | Adoption                                                                                                                                                                |
| :----------------------------- | :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| repository-vocabulary          | [Repository Vocabulary](../../../.agents/knowledge/glossary.md)   | Adopted; domain terms in the [workspace glossary](../01.project/0002-workspace-glossary.md)                                                                             |
| workspace-document-role-design | Registry                                                          | Adopted for every profile in the Registry; checked by `validate-document-profiles.mjs`, which refuses a document that skips the common form or repeats a common section |
| QA-STAGES-1                    | [Quality policy](../04.quality/0002-quality.md#ci-gate-placement) | Adopted: every Git stage has a stated owner and evidence                                                                                                                |

##### Stage Ownership

| Stage | Owns                                                                                                                                   | Does not own                          |
| :---- | :------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------ |
| 00    | Repository purpose, local terms, architecture of the workspace and the implemented site, process, quality, environment and maintenance | Site requirements or change contracts |
| 01    | Durable, solution-independent site requirements                                                                                        | Executable interfaces                 |
| 03    | Open change packages: Spec, design, Plan and Tasks                                                                                     | Operator education                    |
| 05    | Site guides, operations policies, runbooks, incidents and postmortems                                                                  | Workspace rules                       |
| 90    | Research, audits and reference data                                                                                                    | Normative rules                       |
| 99    | Templates, profiles, schemas and lifecycle vocabulary                                                                                  | Project decisions                     |

##### Identity and Path Rules

Workspace control-plane descriptions, persistent implemented baseline
architectures for `buenhyden.github.io`, and enduring workspace decisions live
in `docs/00.workspace/02.architecture/` (`WS-AD-####`, `WS-ADR-####`). A design
that is not implemented yet is the `design.md` of its Spec package, and
[architecture promotion](0002-document-lifecycle.md#architecture-promotion)
decides what moves where before the package is removed. Stage number 02 and the
`PROD-` numbers are retired and never used again.

| Folder                                          | Profile (`type`)                                | `artifact_id` |
| :---------------------------------------------- | :---------------------------------------------- | :------------ |
| `00.workspace/01.project/`                      | `governance/workspace-project`                  | `WS-PRJ-####` |
| `00.workspace/01.project/####-*-glossary.md`    | `governance/workspace-glossary`                 | `WS-PRJ-####` |
| `00.workspace/02.architecture/01.descriptions/` | `governance/workspace-architecture-description` | `WS-AD-####`  |
| `00.workspace/02.architecture/02.decisions/`    | `governance/workspace-architecture-decision`    | `WS-ADR-####` |
| `00.workspace/03.process/`                      | `governance/workspace-process-policy`           | `WS-PRC-####` |
| `00.workspace/04.quality/`                      | `governance/workspace-quality-standard`         | `WS-QUA-####` |
| `00.workspace/05.environment/`                  | `governance/workspace-environment-spec`         | `WS-ENV-####` |
| `00.workspace/06.maintenance/`                  | `governance/workspace-maintenance-guide`        | `WS-MNT-####` |

- A document in these folders is named `####-<kebab-slug>.md`, and its ordinal
  is the number of its `artifact_id`.
- Requirement packages use `REQ-####`, with qualified internal IDs such as
  `REQ-####-FR-####`. Spec packages use `SPEC-####`, with members
  `SPEC-####-DESIGN-0001`, `SPEC-####-PLAN-####` and `SPEC-####-TSK-####`; Task
  files are `01.tasks/tsk-####-<slug>.md`. A decision of a design is `DEC-####`
  within its package.
- Stage 05 uses `GDE-####`, `POL-####`, `RUN-####` and `inc-<year>-####`.
  Stage 90 members use `m####-<slug>.md`.
- `title` never repeats the identity. `updated` is the only last-changed key.
- An ID is unique in its namespace and never reused while a current document or
  a retired row holds it.
- `supersedes` and `superseded_by` are single-line YAML flow sequences.

##### Reader Purpose and Proportional Structure

A Requirement owns stakeholder, functional, nonfunctional and interface needs.
An Architecture Description covers context, boundaries, responsibilities and
the views a reader needs, following arc42 and C4 in proportion. An ADR records
one consequential choice and its alternatives; an active ADR is superseded by
a new ADR, never rewritten. A choice that was not taken is a rejected alternative
of the one that was, not a record of its own. A Guide states one reader need, a Policy states
obligations and exceptions, and a Runbook owns a repeatable command sequence
with its stop conditions and recovery. An Incident records observed impact; a
Postmortem is blameless and gives every action an owner. Stage 90 records are
evidence, not policy.

##### Language and Link Rules

One question decides the language of a document: is it read primarily by a person
to decide, learn, or operate, or is it consumed directly by an AI agent runtime
to follow or execute?

| Language | Documents                                                                                                                                                                                                                                                            |
| :------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Korean   | Every README, every human-facing workspace document under `docs/00.workspace/` (including `01.project` through `06.maintenance`), Requirements, Specs, designs, Plans, Stage 05, and Stage 90 (technical terms, commands, paths, and rule IDs may remain in English) |
| English  | Tasks (`03.specs/*/01.tasks/*`), every `AGENTS.md` and `CLAUDE.md`, and every AI-consumed runtime surface under `.agents/`, `.claude/`, and `.codex/`                                                                                                                |

Existing policies in `03.process` to `06.maintenance` adopt Korean progressively
on their next change of meaning (following D2-A); a fix of a link, a state, or
format does not force retroactive translation, and a closed record is never
translated. A policy is written once, not in two languages.

Links are relative Markdown links that resolve in this repository. Links have
four types, each written once in the forward direction:

| Type       | Direction                                                                       |
| :--------- | :------------------------------------------------------------------------------ |
| Normative  | From a document to the current owner whose rule it applies                      |
| Evidence   | From a Task Evidence row to the observation that supports it                    |
| Historical | From a current document to a removed document, by ID and owner, never as a link |
| Navigation | README indexes, related-document lists and stage routers                        |

Stage 03 is temporary, so a durable document links only to its stage root,
`README.md` or `AGENTS.md`, without an anchor. Stage 90 evidence may link
into them.
`scripts/validation/validate-cross-links.mjs` refuses other links into them.

###### Diagram Rules

Add a diagram only where it answers a question that the text or a table does
not. A diagram has this form, and its Mermaid text is the only source:

```text
<!-- DIAGRAM:START id="<kebab-id>" type="<context|architecture|process|recovery>"
mermaid:
<Mermaid text with at most nine nodes, each written as id["Name<br/>detail"]>
-->

![<what the diagram shows>](<relative path>/03.diagrams/<kebab-id>.svg)

<!-- DIAGRAM:END -->
```

- The SVG of a document in `docs/00.workspace/` lies in
  `docs/00.workspace/02.architecture/03.diagrams/`. No document of another stage
  holds a drawn diagram, and none goes into `public/`, which is published with
  the site. A `design.md` shows a diagram only as a fenced `mermaid` block; the
  SVG is drawn when the structure moves to the baseline.
- The `type` says what the diagram shows and so where it stands:

  | `type`         | Shows                                     | Section of a `WS-AD`     |
  | :------------- | :---------------------------------------- | :----------------------- |
  | `context`      | The border, its users and outside systems | 제어 평면 및 시스템 경계 |
  | `architecture` | Components, folders, layers, routes       | 구성 요소와 인터페이스   |
  | `process`      | Steps in order, requests, states          | 실행·수명주기 관점       |
  | `recovery`     | What fails and how it comes back          | 실행·수명주기 관점       |

- A baseline description holds no fenced `mermaid` block, only the form above.
- The text comes first and the diagram after it; no heading exists only for a
  diagram. In a policy it stands in the section that states the same rule. A
  decision record holds no diagram: it belongs in the description of the structure.
- The owner of the document owns its diagram. The README of the architecture folder
  lists every diagram with the document and section that show it. Where the text and
  a diagram differ, the text holds.
- One SVG serves both themes through `prefers-color-scheme`, uses the colors of
  the blog theme, loads nothing from outside and stays under 32 KiB.
- A change to a route, workflow, content field or document state that a diagram
  shows updates the Mermaid text and the SVG in the same change. The
  [diagram skill](../../../.agents/skills/diagram-patterns/SKILL.md) holds the steps.
- The SVG names its source in `data-mermaid`, the SHA-256 of the Mermaid text.
  `validate-document-diagrams.mjs` prints the value when it differs, compares the
  words and the arrows of both, and checks the folder, the section and the list. It
  does not check which line a label stands beside; the reviewer does.

###### Writing Form

| Part                            | Rule                                                                                                                                     |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------- |
| Registered headings and columns | As registered, never translated                                                                                                          |
| Headings an author adds         | In the language of the document, at the fourth level or below                                                                            |
| Sentences                       | Korean ends in `합니다`; a table cell or a short list may be a noun phrase. English uses the present tense, and the imperative for steps |
| Terms                           | The word of the glossary, and one word for one thing                                                                                     |
| Paths, commands, IDs and states | In a code span, never translated                                                                                                         |
| Dates                           | `YYYY-MM-DD`; a time carries its zone                                                                                                    |
| Quotations                      | In the original language, marked as a quotation                                                                                          |
| A section that does not apply   | Leave out an optional one; in a required one, say why it does not apply                                                                  |

The guidance in a template is in the language of the document it makes. It starts
with `작성 안내:` or `Author prompt:`, says what to write, and is deleted with the
last placeholder.

The `lifecycle` key (`draft`, `active`, `deprecated`) says whether a document is in
force when its `status` cannot: in a Task and an incident, whose `status` is an
execution state, and in a runtime file without a `status`. No other document has it.

###### Korean Writing Rules

Korean prose follows the National Institute of Korean Language norms
([한글 맞춤법](https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0001&regltn_no=182),
[외래어 표기법](https://korean.go.kr/kornorms/regltn/regltnView.do?regltn_code=0003&regltn_no=425)).

Outside `docs/`, a file states its rule instead of citing where it was decided:
it names no Spec, Task or decision ID as rationale.

#### 상태 전이 및 승인 절차

1. Find the existing owner and its unique Registry path match.
2. Use the bound template and the profile's identity contract.
3. Write the minimum document that answers the stage question.
4. Update the folder README when membership or navigation changes.
5. Link in the allowed direction only.
6. Validate metadata, required sections, lifecycle and cross-links.

What becomes of a document that stops being current is owned by the
[lifecycle policy](0002-document-lifecycle.md). A document-authority change is
reviewed by the operator under
[Review Evidence Grades](../04.quality/0002-quality.md#review-evidence-grades);
an agent's review is advice and never a second human approval.

#### 예외 처리 및 만료 규칙

A Registry-bound machine consumer may read a document path directly; that
reference is not a link and follows the consumer's contract.

## 적용과 확인

### 적용 방법

Follow the [authoring workflow](#상태-전이-및-승인-절차) with the
[Stage Ownership](#stage-ownership) and
[Identity and Path Rules](#identity-and-path-rules).

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
node scripts/validation/validate-document-index-parity.mjs --requirement-directory docs/01.requirements
node scripts/validation/validate-document-index-parity.mjs --architecture-description-directory docs/00.workspace/02.architecture/01.descriptions
node scripts/validation/validate-document-index-parity.mjs --adr-directory docs/00.workspace/02.architecture/02.decisions
node scripts/validation/validate-document-diagrams.mjs
npm run format:check
```

## 관계와 출처

### 관련 문서

- `requires`: [Document Lifecycle Policy](0002-document-lifecycle.md) — owns creation, transition graphs, completion, and retirement.
- `requires`: [SDLC](0001-sdlc.md) — owns stage-to-phase boundaries and durable-meaning promotion rules.
- `requires`: [Stage 99](../../99.templates/README.md) — owns machine-readable Registry profiles, schemas, and templates.
- `requires`: [Quality Policy](../04.quality/0002-quality.md) — owns review evidence grades and CI gate placement.
- `related`: [Registry-Driven Document Governance Architecture](../02.architecture/01.descriptions/0003-document-governance-and-registry.md) — architectural view of document governance and validators.
- `related`: [Registry-Enforced Single-Form Document Governance Without an Archive Stage](../02.architecture/02.decisions/0002-registry-enforced-governance-without-archive.md) — ADR explaining single-form enforcement and archive removal.

### 외부 근거

- [arc42](https://arc42.org/), [C4](https://c4model.com/),
  [ADR](https://adr.github.io/) and [Diátaxis](https://diataxis.fr/) inform
  document purpose and structure; they create no execution authority.
