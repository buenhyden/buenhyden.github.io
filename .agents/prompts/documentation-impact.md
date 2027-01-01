---
title: "Documentation Impact Contract"
version: "1.3.1"
type: "governance/prompt-contract"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROMPT-DOCUMENTATION-IMPACT"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Documentation Impact Contract

## 문서 개요

### 목적과 독자

Decide which documents a change obliges, and which current owner holds each one,
before anything is written. The common failure this prevents is creating a new
document for meaning an existing owner already carries, which produces two
sources that disagree later.

### 책임과 적용 범위

This contract owns the one output described under
[Output Contract](#output-contract). It approves nothing and starts no other work.

## 내용 계약

### 입력과 전제

- The change's path list.
- `docs/99.templates/registry.json`, the sole machine authority for path
  matching and profile identity.
- The stage indexes that route the affected areas.

### 본문과 규칙

#### Invocation

Read before authoring or editing any governed document as part of a change, and
again before a completion claim, to confirm nothing the change touched was left
without an owner.

#### Retirement

Retire this contract if impact resolution becomes an executable audit that emits
the same table from the registry.

#### Output Contract

One table. Each row names the affected document, its current canonical owner,
the required action, and the reason.

The action is exactly one of `create`, `update`, `supersede`, `retire` or
`none`. `none` is a real answer and is used when an existing owner already
covers the meaning without change; it is stated rather than left off the table.

A `create` row also states which existing owner was considered and why it does
not cover the meaning.

Include affected derived maps and summaries. Follow
[fact invalidation](../governance/agent-operation.md#fact-provenance-and-invalidation)
when an owner changes, expires or disappears: record the affected claim, source
revision and revalidation/removal action. A deletion signal does not authorize
access to private backups. A change under `content/**` or the content package
obliges no document here: it arrives by a publication pull request, whose
review the Approval Policy owns. Keep the impact receipt in the owning Task; do
not introduce a second progress log.

## 적용과 확인

### 적용 방법

Read it when [Invocation](#invocation) says so, and return only the
[Output Contract](#output-contract).

### 확인 기준

Check form and links with
`node scripts/validation/validate-document-profiles.mjs --check` and
`node scripts/validation/validate-cross-links.mjs`.

- Every owner named resolves through `docs/99.templates/registry.json` to a
  profile and an existing path.
- No row proposes a new document where an existing owner covers the meaning,
  which is the SDLC rule that reuses an owner before creating a parallel artifact.
- Every path in the change's path list is either represented by a row or covered
  by a row that states why it obliges no document.
- A row that changes a document's lifecycle state names the transition, since
  the transition graph admits one step at a time.

## 관계와 출처

### 관련 문서

- [`README.md`](README.md)
- [`0003-documentation.md`](../../docs/00.workspace/03.process/0003-documentation.md)
- [`0002-document-lifecycle.md`](../../docs/00.workspace/03.process/0002-document-lifecycle.md)

### 외부 근거

No external source applies.
