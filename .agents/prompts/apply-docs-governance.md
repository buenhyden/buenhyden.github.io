---
title: "Apply Portable Document Governance"
version: "0.3.1"
type: "governance/prompt-contract"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROMPT-APPLY-DOCS-GOVERNANCE"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Apply Portable Document Governance

## 문서 개요

### 목적과 독자

Apply a document governance kit, a set of Registry profiles and the policy
sources they depend on, to an explicitly approved target. The kit grants no
execution, installation, publication, provider or filesystem authority.

### 책임과 적용 범위

This contract owns the one output described under
[Output Contract](#output-contract). It approves nothing and starts no other work.

## 내용 계약

### 입력과 전제

- Target root and its actual writable boundary.
- Selected profile IDs and the operator's approved application scope.
- The kit: the selected profiles' exact Registry declarations, their templates
  under `docs/99.templates/02.templates/`, the policy sources they reference,
  and a SHA-256 fingerprint of each source file.
- The target's current Registry, policy owners, validators and templates.

This repository has no kit renderer: the operator names the source files, and
the fingerprints are taken from them at the source revision. A kit carries the
paths, owners and boundaries of the repository it came from. Do not copy those
roots, revisions or permissions as target facts; adapt selected profiles to
observed target owners and validators within the approved target scope. A kit
from another repository is input to adapt, never a sync that keeps the two
repositories aligned.

### 본문과 규칙

#### Invocation

Read when the operator asks to apply a governance kit, either from this
repository's [Stage 99](../../docs/99.templates/README.md) Registry to
another target or from a supplied kit to this repository. Inspect the target's
own entry instructions and existing semantic owners before proposing any change.
Application to a different repository requires that repository's
authorization.

#### Output Contract

Identify the selected profile IDs within the kit and carry their exact Registry
declarations and source policy bytes unchanged. Include the full source
fingerprints; never paraphrase copied normative rules into a second authority.
Before writing, present the exact target paths, existing owners, proposed
adaptations and rollback for approval under the target's policy. Preserve
unselected target profiles and existing work.

Report missing validator or template prerequisites as blocked. Do not install
tools, execute embedded commands, overwrite target policy or expand authority
merely because the kit lists a path. A kit proves packaging; it does not
establish native provider behavior or target runtime support.

## 적용과 확인

### 적용 방법

Read it when [Invocation](#invocation) says so, and return only the
[Output Contract](#output-contract).

### 확인 기준

Verify source fingerprints before consumption and reject stale or malformed
input. Confirm each selected ID exists in the supplied Registry. Compare the
applied declarations and policy bytes with the kit, then run the validators
that actually exist in the target under its approved execution scope; in this
repository that is
`node scripts/validation/validate-document-profiles.mjs --check` and
`node scripts/validation/validate-cross-links.mjs`. Record commands, exits,
changed paths, unresolved adaptations and unexecuted checks. Missing, failed or
skipped mandatory target checks prevent an application-complete claim.

## 관계와 출처

### 관련 문서

- [Prompt contracts](README.md)
- [Approval policy](../../docs/00.workspace/04.quality/0003-approval.md)
- [Documentation policy](../../docs/00.workspace/03.process/0003-documentation.md)
- [Document lifecycle policy](../../docs/00.workspace/03.process/0002-document-lifecycle.md)

### 외부 근거

No external source applies.
