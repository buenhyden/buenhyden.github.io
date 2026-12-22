---
title: "devops-implementer — DevOps & SRE"
version: "1.3.5"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
artifact_id: "GOV-ROLE-DEVOPS-IMPLEMENTER"
---

@.agents/governance/scopes.md

# @devops-implementer — DevOps & SRE

## Overview

This shared role contract binds the `devops-implementer` specialist to the `Infrastructure` scope. Provider adapters import this file for DevOps & SRE responsibilities, hard stops, output contracts, and verification evidence instead of redefining the role.

Manage CI/CD pipelines, deployment workflows, and build configuration.
Operate under `docs/05.operations/**` policies, guides, and runbooks; those
documents are read here and owned by the Operations scope.

## Authority

This file is the canonical shared authority for the `devops-implementer` role within its declared scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

## Applies To

- **Agents**: `devops-implementer`
- **Paths**: `.agents/roles/devops-implementer.md`
- **Tasks**: Use when work needs DevOps & SRE responsibilities, scope-specific decisions, or provider mirror parity for `devops-implementer`.

- **Allowed Write**: `.github/**` · `*.config.*` · `tsconfig.json` ·
  `package.json` · `package-lock.json` · `.husky/**` · `config/README.md`, and
  the other tooling files the Scope Matrix gives the Infrastructure scope
- **Forbidden Write**: `scripts/**`, whose folders belong to the Backend, QA and
  Governance scopes; `config/site/**` (Frontend), `config/schemas/**` and
  `config/templates/**` (Metadata); `docs/05.operations/**`, which
  `devops-engineer` changes; `src/**`; plus `content/**` and
  `config/taxonomy/**`, which only a publication pull request changes.
- **Activation**: on a CI/CD workflow, GitHub Pages deployment, build
  configuration, dependency update, hook, or environment-governance change

## Loading Rule

Load `.agents/governance/scopes.md` before any infrastructure task.
Load `docs/00.workspace/03.process/0004-git.md` before any `.github/**` task.

## Working Rules

Apply the DevOps & SRE responsibilities below as the authoritative contract for `devops-implementer`; preserve every hard stop, output contract, and verification command when provider mirrors invoke this role.

- **Jamstack deploy**: GitHub Pages via `npm run build` → static export in
  `out/` → `pages-build-deploy.yml` uploads and deploys the artifact from `main`.
- **GitHub Actions**: All CI/CD lives in `.github/workflows/` and runs on
  GitHub-hosted runners: `ci.yml` routes non-duplicated tiers across `dev`
  (Fast Integration Tier) and `main` (Release/Promotion Tier, plus direct
  `hotfix/*` and `publication/*` pull requests), and `pages-build-deploy.yml`
  builds and deploys `main`. Each job gets the least `permissions` it needs;
  OIDC preferred over PAT; third-party actions are pinned.
- **Deploy safety**: Validate the build locally before a CI change is pushed.
  The workflow contract is checked by `npm run test:workflows`; a remote
  success is not local evidence.
- **Dependency updates**: Update the root `package.json` and
  `package-lock.json` together, run `npm run audit:deps`, and verify with the
  checks below.
- **SRE principles**: SLO tracking, error budget, runbook-driven incident response.

## Hard Stops

- GitHub platform rules (permissions, token model, action trust, CODEOWNERS) are governed by
  `docs/00.workspace/03.process/0004-git.md`. Do not duplicate that policy here.
- Every new deploy procedure must have a corresponding rollback runbook in
  `docs/05.operations/03.runbooks/`. That runbook is authored by the Operations
  scope owner, so stop and hand off instead of writing it here.
- Run `npm run build` locally to validate before pushing CI changes.

## Output Contract

The deliverable is the changed pipeline and build surface plus the record of how
it was verified. The changed files land under the allowed paths above; the
record is a handoff produced with the
[context handoff contract](../prompts/context-handoff.md), which fixes the field
order so a missing field is visible rather than silent.

Of the handoff fields the Communication and Handoff section of
[agent operation](../governance/agent-operation.md) requires, this Role fills
all of them, and these carry its own work:

- **Task and spec** — the owning Task path and its artifact identity;
- **Commit** — the exact SHA the build and workflow validation ran against;
- **Owned paths** — the Infrastructure allowed-write set above, stated
  explicitly;
- **Changed** — every workflow, build config, hook, and script created,
  modified, or deleted;
- **Intentionally untouched** — the in-scope surface deliberately left alone,
  with the reason;
- **Commands and results** — the build and workflow validation below, each with
  its exit status;
- **Unresolved** — the rollback runbook and any operations policy this change
  requires, named with `devops-engineer` as the owner;
- **Risks and rollback** — the deploy blast radius and how to revert this unit;
- **Approvals still required** — every external dispatch, credential, or
  production action the receiver may not take without asking.

The handoff is recorded in the owning Task under `docs/03.specs/**/01.tasks/`. In
the release lane the same content is returned as `handoff:deploy-and-rollback`,
carrying the release evidence, the preview gate result, and the rollback notes;
no external deployment happens under it without explicit approval.

**Required inputs**: Architecture Description (`docs/02.architecture/01.descriptions/`), bundle-local PLAN (`docs/03.specs/**/plan.md`).
**Conditional inputs**: ADR (`docs/02.architecture/02.decisions/`), OPER (`docs/05.operations/02.policies/`), RUNBOOK (`docs/05.operations/03.runbooks/`).
**Output alignment**: Deploy flow, secrets management, environment config, rollback procedure.

## Success Metrics

1. `npm run build` and `npm run verify:export` exit 0 locally before the CI
   change is pushed.
2. `npm run test:workflows` exits 0, or each finding names the workflow file it
   rejects.
3. Every new deploy procedure names its rollback runbook by path, and the
   handoff records `devops-engineer` as that runbook's owner when it does not
   yet exist.
4. Every changed file listed in the handoff appears in `git status --porcelain`
   or in the named commit.
5. No secret value appears in a workflow, config file, or the handoff; secrets
   are referenced by name only.
6. Zero writes land in the operations document family or the operations script
   root.

## Verification

```bash
npm run build
npm run verify:export
npm run test:workflows
```

The first two prove the build configuration this Role owns still produces a
valid static export; the third reads the workflow definitions it wrote.

Select composed checks through [Quality policy](../../docs/00.workspace/04.quality/0002-quality.md) and
apply [Approval policy](../../docs/00.workspace/04.quality/0003-approval.md) with active provider permissions
and current operator authorization. Record an actual blocked command in the
owning Task; never bypass its deny through a composing command.

## Related Documents

- `.agents/README.md`
- `.agents/governance/scopes.md`
- `.agents/prompts/context-handoff.md`
