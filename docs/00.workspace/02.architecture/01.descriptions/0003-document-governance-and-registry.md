---
title: "Registry-Driven Document Governance Architecture"
version: "1.4.2"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0003"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# Registry-Driven Document Governance Architecture

## 문서 개요

### 목적과 독자

This description documents how governed Markdown and metadata contracts are
defined, validated, indexed, transitioned, and retired across `docs/`,
`.agents/`, and provider roots. It is written for maintainers, `doc-governor`,
`architect`, and agents authoring or auditing governed
documents.

### 책임과 적용 범위

This document owns the structural view of the `T` (Document Form) layer and its
validation pipeline in `scripts/validation/` and `scripts/lib/docs/`. Authoring
and identifier policy rules stay in
[Documentation Governance Policy](../../03.process/0003-documentation.md), and
lifecycle transition rules stay in
[Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md).
Published blog posts under `content/` follow `config/schemas/` and
`config/taxonomy/`, not the Stage 99 Registry.

## 내용 계약

### 입력과 전제

- Stage 99 templates, schemas, and machine-readable profile definitions are
  entered through [Stage 99 Templates Guide](../../../99.templates/README.md).
- Process and lifecycle rules are owned by
  [Workspace SDLC](../../03.process/0001-sdlc.md),
  [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md), and
  [Documentation Governance Policy](../../03.process/0003-documentation.md).

### 본문과 규칙

#### 이해관계자와 관심사

| Stakeholder        | Primary Concerns                                                                                                                 | Governance Surface                                                                                           |
| :----------------- | :------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| `doc-governor`     | Zero broken links, single current form per profile, schema-validated template updates, exact index parity, honest revision dates | Stage 99 Registry, `docs/99.templates/`, `scripts/validation/*.mjs`, `scripts/lib/docs/`, stage `README.md`s |
| Authors & planners | Clear templates, unambiguous placement, no parallel owners or stale archive directories                                          | `docs/99.templates/02.templates/`, `WS-PRC-0002`, `WS-PRC-0003`                                              |
| Reviewers & CI     | Automated enforcement of lifecycle graphs, Task-derived execution truth, and commit provenance                                   | `.husky/pre-commit`, `ci.yml` `documents` job, range audits                                                  |

#### 제어 평면 및 시스템 경계

Stage 99 separates **declarative form authority** (JSON schemas, Registry
profiles, and templates) from **executable validation** (`scripts/validation/`
and `scripts/lib/docs/`). Every governed document resolves to exactly one
Registry profile by path regex, inherits the four-part common envelope
(`문서 개요`, `내용 계약`, `적용과 확인`, `관계와 출처`), and declares its
role-specific subsections under `내용 계약 / 본문과 규칙`.

Key boundaries:

- **Persistent vs temporary stages**: Stage 00 (`WS-*`), Stage 01 (`REQ-*`),
  Stage 05 (`GDE/POL/RUN/inc-*`), and Stage 99 are durable. Stage 03 (`SPEC-*`),
  with the design of a change that is not implemented yet, is temporary; durable
  documents may link only to its stage root (`README.md` or `AGENTS.md`) without an
  anchor, enforced by `validate-cross-links.mjs`.
- **Machine-consumer link guard**: Direct links to the machine Registry JSON are
  restricted to its registered consumers; human and architecture documents route
  through [Stage 99 Templates Guide](../../../99.templates/README.md).
- **Content contract boundary**: `content/**` is excluded from Stage 99 and
  validated exclusively by `config/schemas/*.schema.json` and
  `config/taxonomy/*.json`.

#### 구성 요소와 인터페이스

| Component                                               | Responsibility                                                                                                  | Primary Consumers / Stage            |
| :------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------- | :----------------------------------- |
| `docs/99.templates/01.contracts/`                       | JSON Schemas for Registry, profile policies, frontmatter, common document contract, ownership                   | Registry validation & unit tests     |
| `docs/99.templates/02.templates/`                       | Canonical scaffolds per profile (`00.workspace`, `01.requirements`, `03.specs`, `05.operations`, `90–94`)       | Document authors & profile checks    |
| `scripts/validation/validate-document-profiles.mjs`     | Enforces path matching, frontmatter key order/types, ordinal parity, required sections, language                | Pre-commit / manual / CI `documents` |
| `scripts/validation/validate-cross-links.mjs`           | Verifies relative links, anchors, temporary-stage link restrictions, machine-consumer rules                     | Manual / CI `documents`              |
| `scripts/validation/validate-document-index-parity.mjs` | Checks stage `README.md` tables against live frontmatter IDs and statuses across 5 directory families           | Manual / CI `documents`              |
| `scripts/validation/audit-package-coherence.mjs`        | Enforces Spec/Plan/Task traceability, criterion mapping, promotion receipts, and Task-derived status            | Manual / CI `documents`              |
| `scripts/validation/audit-lifecycle-transitions.mjs`    | Checks entry states, transition graphs, forecast immutability, and commit-bound evidence (`--staged`/`--range`) | `.husky/pre-commit` / CI `documents` |
| `scripts/validation/audit-metadata-revision.mjs`        | Checks `updated` date freshness, semver monotonicity (`--staged`), and 180-day operations review age            | `.husky/pre-commit` / manual report  |

#### 실행·수명주기 관점

1. **Creation**: Author selects the existing owner or resolves one unique
   Registry profile, assigns the next unused ordinal (`max(active, retired) + 1`),
   and starts in a declared `lifecycle.entry` state (for example `draft` for
   `WS-AD` and `WS-ADR`).
2. **Maintenance**: Meaning changes on approved/active documents transition
   through `in-review` and bump `version`, `updated`, and affected `README.md`
   indexes in the same change. A baseline description that received an
   [architecture promotion](../../03.process/0002-document-lifecycle.md#architecture-promotion)
   keeps its state once the comparison review passed.
3. **Package execution truth**: Inside Stage 03, only Tasks author execution
   state and evidence rows; Spec and Plan author approval and work units only.
   Package progress is derived dynamically by `audit-package-coherence.mjs` and
   never written back.
4. **Retirement**: No archive stage exists. Before deleting a terminal document
   or Spec package, every durable meaning moves to its current owner, consumers
   are repointed, a row is recorded in the stage `README.md`'s `Retired Documents`
   table, and the body is deleted so Git history holds provenance only.

The checks show that a document has the right form; they do not replace the approval
that brings it into force. A document is retired when it is completed, superseded or no
longer needed, and its body goes last.

<!-- DIAGRAM:START id="document-lifecycle" type="process"
mermaid:
flowchart LR
  form["Profile and template<br/>Stage 99"] ==> draft["New document<br/>entry state"]
  draft ==> checks["Document checks<br/>profile, links, state"]
  checks -.->|FAIL| draft
  checks ==> force["In force<br/>active or approved"]
  force ==>|RETIRED| promote["Move the meaning<br/>to its current owner"]
  promote ==> row["Record a row<br/>Retired Documents"]
  row ==> remove["Delete the body<br/>Git keeps the history"]
-->

![A document starts from a profile and template, passes the document checks and comes into force; when it retires its meaning moves to the current owner, a row records it and the body is deleted](../03.diagrams/document-lifecycle.svg)

<!-- DIAGRAM:END -->

Diagram review note: drawn, and compared with `WS-PRC-0002`, `WS-PRC-0003`, `scripts/validation/validate-document-profiles.mjs`, and `scripts/validation/audit-lifecycle-transitions.mjs`.

#### 품질 속성 및 제약

- **Single current form**: Stages 01 and 03 follow only the current Registry form;
  committed evidence rows are never rewritten to retrofit a newer form.
- **Identity immutability**: Ordinals are never reused while an active document
  or `Retired Documents` row holds them, and `artifact_id` matches filename
  ordinals (`path_ordinal_parity: true`).
- **Deterministic language policy**: `scripts/lib/docs/document-language.mjs`
  resolves reader language from path/profile identity (Korean for every README
  and human-facing `docs/` documents including `docs/00.workspace/` policies;
  English for Stage 03 Tasks, `AGENTS.md`/`CLAUDE.md`, and `.agents/` runtime
  surfaces), never by heuristic character ratios.
- **Audit vs gate separation**: Lifecycle and revision audits support report
  mode (exit 0 over history) alongside `--staged` / `--range` blocking gates so
  historical drift never permanently jams unrelated commits.

## 적용과 확인

### 적용 방법

Use this architecture when introducing a new document profile, modifying
Registry contracts, adding a stage index, or troubleshooting `DCP_*` validator
findings. Always update Registry contracts, validators, and unit tests in one
coherent change.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
node scripts/validation/audit-package-coherence.mjs --check
node scripts/validation/audit-lifecycle-transitions.mjs --staged
node scripts/validation/audit-metadata-revision.mjs
```

## 관계와 출처

### 관련 문서

- `requires`: [Documentation Governance Policy](../../03.process/0003-documentation.md) — owns stage ownership, identifiers, language, and link classes.
- `requires`: [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md) — owns creation, maintenance, completion, and retirement procedures.
- `requires`: [Stage 99 Templates Guide](../../../99.templates/README.md) — entry point to Registry profiles, schemas, and templates.
- `designs`: [Registry-Enforced Single-Form Document Governance Without an Archive Stage](../02.decisions/0002-registry-enforced-governance-without-archive.md) — records why single-form and Git-history-only retirement were chosen.
- `related`: [Workspace Control Plane and Repository Topology](0001-workspace-control-plane.md) — situates the `T` layer in the six-layer model.
- `related`: [Validation Runbook](../../04.quality/0001-validation.md) — lists exact local commands for document validators.

### 외부 근거

- [arc42](https://arc42.org/), [C4](https://c4model.com/),
  [ADR](https://adr.github.io/), and [Diátaxis](https://diataxis.fr/) — inform
  document roles and views as referenced by `WS-PRC-0003`; they confer no
  enforcement authority here.
