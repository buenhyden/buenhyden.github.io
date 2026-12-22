---
title: "Rebuild Release Provenance Verification"
version: "0.5.3"
type: "sdlc/product-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-22"
artifact_id: "PROD-ADR-0067"
adoption: "accepted in the source repository as ADR-0067 (0.3.6); moved here as PROD-ADR-0067 under SPEC-0002 (operator 2026-12-16: 'approve options (1) to (3)')"
layer: "architecture"
scope:
  subject: "site"
  layer: "product"
---

# Rebuild Release Provenance Verification

## 문서 개요

### 목적과 독자

This record states why a release artifact is rebuilt from the exact approved source rather than reused from an earlier build. Maintainers and reviewers who change the release builder, its manifest checks or the deployment runbook read it.

### 책임과 적용 범위

This decision covers how a release artifact is bound to its approved source:
the pinned source SHA and run identity, the source check before build, and the
identity comparison of the generated manifest and HTML export at consumption.
It affects the source workflow, the public Pages builder and the
deployment-provenance negative suite. Builder permissions, cleanup and the
operator procedure stay with the workspace architecture and the deployment
runbook.

## 내용 계약

### 입력과 전제

SPEC-0107 AC-06 required a durable provenance decision and a mismatched-source
negative fixture. SPEC-0107 was cancelled on 2026-10-20 and is recorded in the
Retired Package History REQ-0008; this decision carries the provenance boundary
it asked for.

### 본문과 규칙

#### 개발 맥락과 제약

At acceptance, the release path rebuilt the private site's source in a
separate public Pages builder and verified its source identity; this repository
now builds its own commit. The workspace
architecture owns the private/public handoff; the deployment runbook owns the
operator procedure. Neither a successful local build nor a filename proves that
a reusable artifact is bound to the approved source.

When this decision was accepted, the deployment-provenance suite of the private
source repository used different full 40-character source SHAs and required
`SOURCE_SHA_MISMATCH` for the wrong source. Its seven tests passed in the local
2026-10-03 WU03 execution; that suite is not in this repository. That evidence
does not prove a hosted run, a signed attestation, or a SLSA level. This record states
why the release contract keeps exact source identity rather than introducing
artifact reuse based only on a previously successful build.

#### 검토한 기술 대안

Three release options were considered: rebuild from a moving branch, reuse an
earlier artifact, or rebuild from the exact approved source SHA with bound and
verified identity.

| Option                                                                               | Benefit                                                                                                                                                                                           | Cost and Risk                                                                                                                                                                                    | Reason                                                                                                                                                                                               |
| :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rebuild from a moving branch                                                         | Not stated in this ADR.                                                                                                                                                                           | Accepting its current output can deliver a different source revision from the one approved or validated.                                                                                         | Not selected; the ADR selects alternative 3 because a moving branch can deliver an unapproved revision.                                                                                              |
| Reuse an earlier artifact                                                            | Not stated in this ADR.                                                                                                                                                                           | Reuse based on name or successful workflow status does not establish source/builder/run identity or byte integrity at the consumer boundary without an independently verified artifact contract. | Not selected; artifact reuse needs its own reviewed identity/digest/consumer verification contract before adoption.                                                                                  |
| Rebuild from the exact approved source SHA with bound and verified identity (chosen) | Binds source and builder identity into the manifest/export and verifies expected identity before delivery; matches the existing release implementation; missing/mismatched identity fails closed. | Release builders retain the cost of rebuilding from the pinned source; delivery readiness still needs authorized source and target runs plus smoke evidence.                                     | Selected because neither a successful local build nor a filename proves an artifact is bound to the approved source; it keeps exact source identity and matches the existing release implementation. |

Trade-offs:

1. Rebuild from a moving branch and accept its current output. This can deliver
   a different source revision from the one approved or validated.
2. Reuse an earlier artifact based on its name or successful workflow status.
   This does not establish source/builder/run identity or byte integrity at the
   consumer boundary without an independently verified artifact contract.
3. Rebuild from the exact approved source SHA, bind source and builder identity
   into the manifest/export, and verify the expected identity before delivery.
   Keep reuse of quality results separate from reuse of a release artifact.

#### 선택과 근거

Select alternative 3, matching the existing release implementation.

- Pin the full source SHA and declared repository/ref/run/run-attempt identity.
  Verify the checked-out source before build and compare the generated
  manifest and HTML source identity with the expected inputs at consumption.
- Preserve fail-closed missing/mismatched identity results. The independent
  negative fixture must reject the wrong source even when the remainder of its
  manifest is structurally valid; a valid schema is not identity verification.
- Reuse of a successful quality result for the same tree does not imply that an
  earlier build artifact is verified for delivery. Artifact reuse needs its own
  reviewed identity/digest/consumer verification contract before adoption.
- Public builder permissions, private-checkout cleanup, log redaction and
  compatibility rollout order remain owned by the workspace architecture and
  deployment runbook. This decision grants no workflow, remote, billing,
  credential, publication or deployment change authority.
- A hosted job that never starts because of billing or spending limits supplies
  no runtime PASS. Preserve the blocked result and obtain executed hosted
  evidence when the account owner resolves the external prerequisite.

##### Authority and Effect

The author accepted version 0.1.0 on 2026-10-03 through the explicit ADR-0067
decision-acceptance reply. Version 0.1.1 records that acceptance and the lifecycle
transition without changing the selected technical boundary. That acceptance
recorded the accepted-ADR part of SPEC-0107 AC-06; hosted execution remains
separate.

The record status is `accepted` and its owner role is `architect`. It was added
to the private source repository in commit `5652edbd33` on 2026-10-03 and moved
to this repository with its number, as PROD-ADR-0067, on 2026-12-16. Under the
[Documentation Policy](../../00.workspace/03.process/0003-documentation.md), an ADR is
accepted when its recorded status is `accepted` and the operator has merged the
pull request that set it.

No existing ADR is superseded. This decision records the provenance trade-off
already implemented beneath the workspace control-plane architecture. It does
not duplicate the operator procedure, the CI gate policy, or the private/public
permission and cleanup contracts.

#### 운영 영향 및 이관 대상

At acceptance, the local manifest/export tests were useful evidence of source
identity validation, and release builders retain the cost of rebuilding from
the pinned source. Delivery readiness still needs successful authorized source
and target runs plus smoke evidence; local tests cannot replace those results.

Future artifact reuse is possible only after an explicit reviewed verification
contract demonstrates source/builder identity and byte integrity at its actual
consumer. This ADR defines no attestation service, caching framework or SLSA
certification. Reversal requires a successor decision and negative fixtures
that retain the required source-identity protection.

## 적용과 확인

### 적용 방법

The decision matches the existing release implementation; the operator procedure that applies it is the [Deployment runbook](../../05.operations/03.runbooks/0003-deploy.md).

### 확인 기준

The Pages workflow contract suite requires the deploy workflow to compare the
checked-out commit with the run's own commit SHA before the build, and rejects a
workflow that drops, weakens or reorders that comparison. It reads the workflow
text and does not run the comparison: the negative fixture for a wrong source
stayed in the private source repository. Hosted delivery is verified only by
executed hosted runs.

## 관계와 출처

### 관련 문서

- defines: AD-0001 Workspace control-plane architecture, in the private source repository
- operates: [Deployment runbook](../../05.operations/03.runbooks/0003-deploy.md)
- verifies: Pages workflow contract suite (`.github/scripts/validate-pages-workflow.test.mjs`)
- implements: Public Pages deploy workflow (`.github/workflows/pages-build-deploy.yml`)

### 외부 근거

No external source; the decision rests on the release implementation and the local test results recorded above.
