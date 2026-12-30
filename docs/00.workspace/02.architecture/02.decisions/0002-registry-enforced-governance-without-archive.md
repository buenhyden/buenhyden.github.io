---
title: "Registry-Enforced Single-Form Document Governance Without an Archive Stage"
version: "1.0.1"
type: "governance/workspace-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-30"
artifact_id: "WS-ADR-0002"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture decisions in PR #324 (2026-12-30)"
---

# Registry-Enforced Single-Form Document Governance Without an Archive Stage

## 문서 개요

### 목적과 독자

This decision records why governed documents under `docs/`, `.agents/`, and
provider roots follow a single machine-enforced current form defined by the
Stage 99 Registry, derive Spec package execution exclusively from Tasks, and
retire obsolete documents via in-stage `Retired Documents` tables and body
deletion instead of keeping an archive directory. It is written for
maintainers, `doc-governor`, `architect`, and `template-patcher`.

### 책임과 적용 범위

This decision governs the document contract model across Stages 00, 01, 02, 03,
05, 90, and 99. Published blog content under `content/` is excluded and
governed by `config/schemas/` and `config/taxonomy/`.

## 내용 계약

### 입력과 전제

- Stage ownership and identity rules live in
  [Documentation Governance Policy](../../03.process/0003-documentation.md).
- Lifecycle state machines and retirement steps live in
  [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md).

### 본문과 규칙

#### 현재 맥락과 결정 동인

Long-lived governance repositories frequently accumulate three failure modes:

- **Form fragmentation**: older documents keep obsolete headings and metadata
  keys, forcing readers and scripts to support multiple legacy versions.
- **Status drift**: Spec/Plan summaries and Task execution tables report
  conflicting progress.
- **Archive sprawl**: a dedicated `98.archive/` directory attracts broken links,
  duplicate search hits, and agents mistakenly citing retired specs as current
  rules.

#### 검토한 대안

1. **Conventional templates without machine enforcement + `98.archive/` folder**:
   Rely on Markdown templates and manual review, moving completed specs to an
   archive directory. Rejected because manual checks miss frontmatter/link
   drift, and archived files continue polluting search results and agent
   context as false authority.
2. **Multi-version form compatibility**: Allow older schema versions to coexist
   indefinitely inside Stages 01–03. Rejected because every validator and agent
   would need branching logic per historical schema version.
3. **Registry-enforced single current form + Task-only execution truth +
   Git-history-only retirement (Chosen)**: Make Stage 99 the sole machine
   authority for profiles, headings, language, and lifecycle graphs; derive
   package execution solely from Tasks; and delete retired bodies after
   promoting durable meanings and logging a `Retired Documents` row in the
   stage `README.md`.

#### 선택된 결정과 이유

Adopt **Option 3**: enforce one current document form through Stage 99
validators (`validate-document-profiles.mjs`, `validate-cross-links.mjs`,
`validate-document-index-parity.mjs`, `audit-package-coherence.mjs`,
`audit-lifecycle-transitions.mjs`, `audit-metadata-revision.mjs`) and keep no
archive stage.

Reasons:

- **Zero stale-authority confusion**: Active directories hold only live,
  valid documents; retired artifacts are named by ID and current owner in
  `Retired Documents`, while Git history retains provenance.
- **Single execution source**: Deriving Spec package progress from Tasks
  eliminates manual status synchronization bugs.
- **Actionable gates**: Running lifecycle and revision checks in `--staged`
  and `--range` modes blocks new violations without turning historical commits
  into permanent red builds.

#### 긍정적·부정적 영향 및 후속 조치

**Positive impacts**:

- Agents and humans read a small, clean corpus where every file conforms to
  one predictable four-section envelope and verified cross-links.
- Broken links into temporary Stages 02/03 or retired documents are caught
  automatically before merge.

**Negative impacts and trade-offs**:

- Authors must follow profile entry states (`draft` for `WS-AD`, `proposed` for
  `WS-ADR`), bump `version` and `updated` on every content edit, and update
  stage `README.md` indexes atomically.
- Form upgrades require migrating live consumers and validators in the same
  change (while keeping committed evidence rows untouched).

**Follow-up actions**:

- Maintain document validator execution in `.husky/pre-commit` (staged
  lifecycle/revision) and `ci.yml` `documents` job (profiles, cross-links,
  5x index parity, coherence, agent imports, lifecycle range).

## 적용과 확인

### 적용 방법

Author new governed documents from Stage 99 templates, validate them locally
before committing, and retire completed packages strictly through the five-step
procedure in [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md#retirement).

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

- `designs`: [Registry-Driven Document Governance Architecture](../01.descriptions/0003-document-governance-and-registry.md) — describes the Stage 99 and validator component topology.
- `requires`: [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md) — owns creation, transition, and retirement procedures.
- `requires`: [Documentation Governance Policy](../../03.process/0003-documentation.md) — owns stage ownership, identifiers, language, and link rules.
- `requires`: [Stage 99 Templates Guide](../../../99.templates/README.md) — entry point to Registry profiles, schemas, and templates.

### 외부 근거

No external standard mandates this governance model; it is enforced by
`scripts/validation/*.mjs` and Stage 99 JSON schemas.
