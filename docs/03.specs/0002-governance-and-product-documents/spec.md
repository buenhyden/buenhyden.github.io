---
title: "Document Gate and Product Documents"
version: "1.0.2"
type: "sdlc/spec"
status: "approved"
owner: "architect"
updated: "2026-12-16"
artifact_id: "SPEC-0002"
adoption: "운영자 2026-12-16: 'approve both Specs and Plans' (1.0.0)"
layer: "specs"
scope:
  subject: "site"
  layer: "workspace"
---

# Document Gate and Product Documents

## 문서 개요

### 목적과 독자

This change finishes giving this repository the documentation governance of `blog-data`: its document checks run in CI, and the site's product documents that still live in `blog-data` move here. The operator uses this Spec to approve the scope; the document-governance and devops maintainers use it to know what changes.

### 책임과 적용 범위

It covers this repository's CI and hooks for document checks, and the product requirement, architecture, decision and runbook documents of the site. Retiring the moved documents in `blog-data` is `blog-data`'s own change under its SPEC-0180 and is named here only as the hand-off.

## 내용 계약

### 입력과 전제

The operator decided on 2026-12-16 that this repository carries `blog-data`'s documentation governance, rules and SDLC, and that the product documents move here after both history cutovers (P17), which are done. `blog-data` SPEC-0180 handed its criterion on governance parity (SPEC-0180-AC-0012) to this Spec.

Measured on `main` `5d70b905f2`:

- The governance structure is here: `.agents` (32 Roles, 20 Skills), `docs/00.workspace`, Stages 01 to 05 and 99, the Registry and the validators. Document profiles (243 targets), package coherence and the repository boundary report 0 findings.
- No CI job or hook runs those validators; CI runs content, build, lint and tests only.
- The product documents are still in `blog-data`: REQ-0006, AD-0006, ADR-0006, ADR-0067, ADR-0081, PROD-ADR-0102, PROD-ADR-0103, RUN-0003 and RUN-0023. `PRODUCT.md` and `DESIGN.md` are already here, with copies left in `blog-data`.

### 본문과 규칙

#### Overview

##### Goal

A pull request that breaks a document contract fails here as it does in `blog-data`, and the documents that describe this site live with it.

##### Consumers

- Contributors and agents changing documents in this repository.
- Readers of the site's requirements, decisions and runbooks.

#### Scope

##### In Scope

- A CI job that runs the document gate on every pull request: document profiles, index parity, package coherence, lifecycle transitions, metadata revisions, agent imports and cross-links.
- The product documents above, moved with their identifiers, links repointed and the parts about `blog-data`'s private notes left out.
- The hand-off to `blog-data`: it records the moved documents in its history owners and deletes them and the two copies.

##### Out of Scope

- The blog and business-site separation (SPEC-0001).
- Changing the governance rules themselves.

#### Behavior Contract

##### Inputs and Outputs

| Input                                       | Output                                          |
| ------------------------------------------- | ----------------------------------------------- |
| A pull request changing a governed document | The document gate runs and reports each finding |
| A reader looking for the site's decisions   | Finds them in this repository's `docs/`         |

##### Failure Behavior

- A document-gate finding fails the pull request's CI.
- A link to a moved document that still points into `blog-data` fails the link check.

#### Acceptance Criteria

##### Criteria

| Criterion         | Outcome                                                                                                                                                                                                                                                                                            | Required |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| SPEC-0002-AC-0001 | CI runs the document gate on every pull request into `main`, and it passes on `main`.                                                                                                                                                                                                              | yes      |
| SPEC-0002-AC-0002 | REQ-0006, AD-0006, ADR-0006, ADR-0067, ADR-0081, PROD-ADR-0102, PROD-ADR-0103, RUN-0003 and RUN-0023 are current documents here with their numbers (architecture documents take the `PROD-` prefix this repository's Registry requires, amended 2026-12-16, operator), and pass the document gate. | yes      |
| SPEC-0002-AC-0003 | `blog-data` no longer holds the moved documents or the copies of `PRODUCT.md` and `DESIGN.md`, and its checks pass.                                                                                                                                                                                | yes      |

##### Verification Strategy

| Check ID           | Guarantee                               | Input              | Trust Boundary | Required When     | Evidence        |
| ------------------ | --------------------------------------- | ------------------ | -------------- | ----------------- | --------------- |
| SPEC-0002-CHK-0001 | The document gate passes here           | Branch checkout    | Local and CI   | Every work unit   | Command results |
| SPEC-0002-CHK-0002 | `blog-data`'s checks pass after removal | `blog-data` branch | Local and CI   | Before acceptance | Command results |

## 적용과 확인

### 적용 방법

The Plan wires the gate first, then moves the documents, then hands off to `blog-data`.

### 확인 기준

The criteria above, with the commands and results recorded in the Task.

## 관계와 출처

### 관련 문서

- SPEC-0001, the separation of the blog and the business site

### 외부 근거

No external source; the measurements come from this repository and `blog-data` on 2026-12-16.
