---
title: "Agent Scope and Ownership Policy"
version: "5.1.1"
type: "governance/rule"
status: "active"
owner: "doc-governor"
updated: "2026-12-28"
artifact_id: "GOV-POL-SCOPES"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Agent Scope and Ownership Policy

## 문서 개요

### 목적과 독자

Select one dominant scope for each task and load adjacent policy only when the
work crosses a boundary. Scope controls write ownership; role names do not grant
unlimited repository access. This repository builds, renews and delivers the
public blog, so every scope below serves that site, its published posts and its
own governance.

### 책임과 적용 범위

It decides which scope and Role may write a path. Approval of the change itself stays
with the [Approval Policy](../../docs/00.workspace/04.quality/0003-approval.md).

## 내용 계약

### 입력과 전제

The inputs are the paths the task will read and write.

### 본문과 규칙

#### Scope Matrix

This matrix is the path-ownership authority of this repository. A path it does
not cover has no owner yet: decide its scope here in the same change that adds
the path.

| Scope          | Typical paths                                                                                                                                                                                                                                                                                | Focus                                                                      | Constraint                                                                                   |
| :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| Governance     | `AGENTS.md`, `CLAUDE.md`, `RTK.md`, `.claude/**`, `.codex/**`, `.agents/**`, `scripts/validation/**`, `scripts/ops/**`, `scripts/setup/**`, `scripts/lib/runtime/**`                                                                                                                         | Agent entries, policies, Roles, Skills, provider bindings and their checks | Changes keep the Stage 99 forms and pass the agent-import check                              |
| Product        | `PRODUCT.md`, `docs/01.requirements/**`                                                                                                                                                                                                                                                      | What readers get from the blog and its acceptance                          | Product changes start from a Requirement                                                     |
| Architecture   | `docs/02.architecture/**`, `docs/00.workspace/02.architecture/**`                                                                                                                                                                                                                            | Site structure, decisions and their records                                | A structural change records its decision                                                     |
| Documentation  | `docs/**`                                                                                                                                                                                                                                                                                    | Governed documents and their lifecycle                                     | Every document follows its Registry profile                                                  |
| Metadata       | `docs/99.templates/**`, `config/schemas/**`, `config/templates/**`                                                                                                                                                                                                                           | Document shapes, templates and JSON schemas                                | A profile and its template change together                                                   |
| Frontend       | `src/app/**`, `src/components/**`, `src/i18n/**`, `public/images/**`, `public/favicon.svg`, `config/site/**`, `root-files/**`, `DESIGN.md`                                                                                                                                                   | Pages, components, styles, assets and site settings                        | `DESIGN.md` is the design authority for any redesign                                         |
| Backend        | `src/lib/**`, `src/generated/**`, `public/*`, `scripts/media/**`, `scripts/content/**`, `scripts/lib/**` except `scripts/lib/runtime/**`                                                                                                                                                     | Content loading, prebuild media/SEO/search generators and shared scripts   | A change to what the build reads is checked against `config/schemas/` and `config/taxonomy/` |
| QA             | `tests/**`, `scripts/test/**`, `scripts/validate/**`, `scripts/audit/**`, `.agents/evaluations/**`, and active task evidence                                                                                                                                                                 | Test strategy, static export audit, checks and evidence                    | Evidence records real commands and results                                                   |
| Infrastructure | `.github/**`, `package.json`, `package-lock.json`, `*.config.*`, `tsconfig.json`, `.husky/**`, `.nvmrc`, `.node-version`, `.python-version`, `.npmrc`, `release-please-config.json`, `.release-please-manifest.json`, `CHANGELOG.md`, `.prettierrc.json`, `.prettierignore`, `.editorconfig` | CI, Pages delivery, tooling and dependencies                               | Workflows run on GitHub-hosted runners with zero repository secrets for builds               |
| Security       | `.gitignore`, `.husky/**`, and trust boundaries across paths                                                                                                                                                                                                                                 | Secrets, untrusted input and the public boundary                           | Never expose secrets; escalate critical findings                                             |
| Operations     | `docs/05.operations/**`                                                                                                                                                                                                                                                                      | Guides, policies, runbooks and incidents for running the site              | Operational change follows its runbook                                                       |
| Public Content | `content/**`, `config/taxonomy/**`, `public/images/content/**`                                                                                                                                                                                                                               | Published posts, post assets and taxonomy contracts                        | Changes arrive only by a publication pull request                                            |

`.husky/**` has Infrastructure and Security ownership with Infrastructure
primary. Root `.gitignore` is Security-primary with
Governance and Infrastructure ownership. `DESIGN.md` has Product, Architecture,
Frontend and Documentation ownership with Frontend primary for redesign work and
Product primary for what a page must do. `PRODUCT.md` is Product-primary.

`content/**` holds no working-root entry file, because the site build reads
every Markdown file under it as a published post. Published posts, their assets
under `public/images/content/`, and `config/taxonomy/**` arrive together by a
publication pull request; no Role here writes them. `publication-reviewer`,
`content-package-auditor` and `public-boundary-guard` review such a pull
request read-only, and a person merges it.

A working-root `AGENTS.md` and its `CLAUDE.md` shim, at the paths listed in
[the runtime entry contract](runtime-entry.md), are Governance-primary and keep
their path's own scopes: the `agent-runtime-engineer` Role maintains them while
the root's owner still governs the root.

The root `README.md` and `src/README.md` belong to Frontend, `scripts/README.md` to
Backend and `config/README.md` to Infrastructure; the Role in their frontmatter `owner`
maintains them. Release Please writes `CHANGELOG.md`; no Role edits it by hand.
Files directly under `public/`, except `public/favicon.svg`, are build output of
`scripts/content/**`: change the generator or its `root-files/**` source, then
rebuild.

Evaluation evidence under `.agents/evaluations/**` preserves Governance and QA
ownership only.

#### Ownership Rules

1. State the dominant scope before substantial work.
2. Give each writer exclusive, explicit paths. Reviewers are read-only. Where a
   working root lists several writer Roles, the controller picks one writer per
   task and names it in the PR or the owning run record.
3. Treat a shared worktree as concurrent state; never revert another owner's
   edits.
4. Stop and hand off when the next required edit belongs to another scope.
5. Multi-scope work requires a controller that sequences owners and integrates
   evidence.
6. Approval boundaries in `0003-approval.md` override ordinary allowed-write scope.
7. A path no scope owns is a contract gap, not an open path: decide its owner in
   this matrix before the change lands.

Before transferring write ownership, release the prior writer, resolve overlapping
writers and follow [the resume decision](agent-operation.md#resume-decision).
A validated receipt cannot widen this matrix or supply missing human approval.

#### Scope-Specific Triggers

- Governance loads `0005-architecture.md`, `harness.md`, and `0002-quality.md`.
- Documentation and Metadata load `0003-documentation.md`.
- Product and Frontend load root `PRODUCT.md` and `DESIGN.md`; Infrastructure
  loads `0004-git.md`.
- Public Content loads `0001-workspace.md` and the publication pull request rules
  in `0003-approval.md`.
- Any secrets, auth, untrusted input, or deployment boundary loads the Security
  scope and requires an independent review.

## 적용과 확인

### 적용 방법

Find each path in the [Scope Matrix](#scope-matrix), pick the dominant scope and
apply its [triggers](#scope-specific-triggers).

### 확인 기준

The controller confirms changed paths match delegated ownership and that every
cross-scope handoff has an evidence owner before completion.

## 관계와 출처

### 관련 문서

- [`agent-operation.md`](agent-operation.md)
- [`0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md)
- [`0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md)
- [`../roles/README.md`](../roles/README.md)

### 외부 근거

No external source applies.
