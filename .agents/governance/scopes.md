---
title: "Agent Scope and Ownership Policy"
version: "4.1.0"
type: "governance/rule"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "GOV-POL-SCOPES"
---

# Agent Scope and Ownership Policy

## Overview

Select one dominant scope for each task and load adjacent policy only when the
work crosses a boundary. Scope controls write ownership; role names do not grant
unlimited repository access. This repository builds, renews and delivers the
public blog, so every scope below serves that site, its published posts and its
own governance.

## Scope Matrix

This matrix is the path-ownership authority of this repository. A path it does
not cover has no owner yet: decide its scope here in the same change that adds
the path.

| Scope          | Typical paths                                                                                                                                                   | Focus                                                                      | Constraint                                                                |
| :------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------ |
| Governance     | `AGENTS.md`, `CLAUDE.md`, `RTK.md`, `.claude/**`, `.codex/**`, `.agents/**`, `scripts/validation/**`, `scripts/ops/**`                                          | Agent entries, policies, Roles, Skills, provider bindings and their checks | Changes keep the Stage 99 forms and pass the agent-import check           |
| Product        | `PRODUCT.md`, `docs/01.requirements/**`, `business-content/**`                                                                                                  | What readers get from the blog and its acceptance                          | Product changes start from a Requirement                                  |
| Architecture   | `docs/02.architecture/**`, `docs/00.workspace/02.architecture/**`                                                                                               | Site structure, decisions and their records                                | A structural change records its decision                                  |
| Documentation  | `docs/**`                                                                                                                                                       | Governed documents and their lifecycle                                     | Every document follows its Registry profile                               |
| Metadata       | `docs/99.templates/**`, `config/contracts/**`                                                                                                                   | Document shapes, templates and post profiles                               | A profile and its template change together                                |
| Frontend       | `src/app/**`, `src/components/**`, `src/contexts/**`, `images/**`, `root-files/**`, `config/{_default,development,business,production}/**`, `DESIGN.md`         | Pages, components, styles, assets and the site's visible settings          | `DESIGN.md` is the design authority for any redesign                      |
| Backend        | `src/lib/**`, `src/types/**`, `src/generated/**` (except the knowledge disclosure), `scripts/build/**`, `scripts/lib/**`, `api/**`                              | Content loading, generators, build scripts and the `blog-api` Worker       | A change to what the build reads is checked against the content package   |
| QA             | `tests/**`, `scripts/test/**`, `scripts/validate/**`, `.agents/evaluations/**`, and active task evidence                                                        | Test strategy, fixtures, checks and evidence                               | Evidence records real commands and results                                |
| Infrastructure | `.github/**`, `package.json`, `package-lock.json`, `*.config.*`, `tsconfig.json`, `.husky/**`, `.nvmrc`, `.prettierrc.json`, `.prettierignore`, `.editorconfig` | CI, delivery, tooling and dependencies                                     | Workflows run on GitHub-hosted runners; secrets live only in Environments |
| Security       | `.gitignore`, `.gitattributes`, `.husky/**`, and trust boundaries across paths                                                                                  | Secrets, untrusted input and the public boundary                           | Never expose secrets; escalate critical findings                          |
| Operations     | `docs/05.operations/**`                                                                                                                                         | Guides, policies, runbooks and incidents for running the site              | Operational change follows its runbook                                    |
| Public Content | `content/**`, `config/content/**`, `src/generated/knowledge-disclosure.json`                                                                                    | Published posts and the content package they arrive with                   | Changes arrive only by a publication pull request                         |

`.husky/**` has Infrastructure and Security ownership with Infrastructure
primary. Root `.gitignore` and `.gitattributes` are Security-primary with
Governance and Infrastructure ownership. `DESIGN.md` has Product, Architecture,
Frontend and Documentation ownership with Frontend primary for redesign work and
Product primary for what a page must do. `PRODUCT.md` is Product-primary.

`content/**` holds no working-root entry file, because the site build reads
every Markdown file under it as a published post. Published posts, their assets
and the content package (`config/content/**` and
`src/generated/knowledge-disclosure.json`) arrive together by a publication pull
request; no Role here writes them. publication-reviewer, content-package-auditor
and public-boundary-guard review such a pull request read-only, and a person
merges it.

A working-root `AGENTS.md` and its `CLAUDE.md` shim, at the paths listed in
[the runtime entry contract](runtime-entry.md), are Governance-primary and keep
their path's own scopes: the agent-runtime-engineer Role maintains them while
the root's owner still governs the root.

The business site lives here for an interim period. `business-content/**`
holds its pages and is Product-primary. `config/business/**` and
`src/app/**/*.business.tsx` are Frontend, `src/lib/business/**` and
`scripts/build/generate-business-public.mjs` are Backend, the business tests
are QA, and `.github/workflows/business-site-deploy.yml` is Infrastructure with
Security review, since it uses the deploy Environment. A business page change
is a site change and never arrives by a publication pull request.

Evaluation evidence under `.agents/evaluations/**` preserves Governance and QA
ownership only.

## Ownership Rules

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

## Scope-Specific Triggers

- Governance loads `0005-architecture.md`, `harness.md`, and `0002-quality.md`.
- Documentation and Metadata load `0003-documentation.md`.
- Product and Frontend load root `PRODUCT.md` and `DESIGN.md`; Infrastructure
  loads `0004-git.md`.
- Public Content loads `0001-workspace.md` and the publication pull request rules
  in `0003-approval.md`.
- Any secrets, auth, untrusted input, or deployment boundary loads the Security
  scope and requires an independent review.

## Verification

The controller confirms changed paths match delegated ownership and that every
cross-scope handoff has an evidence owner before completion.

## Related Documents

- [`agent-operation.md`](agent-operation.md)
- [`0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md)
- [`0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md)
- [`../roles/README.md`](../roles/README.md)
