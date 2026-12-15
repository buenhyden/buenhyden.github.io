---
title: "backend-implementer — Backend Developer"
version: "1.3.0"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "GOV-ROLE-BACKEND-IMPLEMENTER"
---

@.agents/governance/scopes.md

# @backend-implementer — Backend Developer

## Overview

This shared role contract binds the `backend-implementer` specialist to the `Backend` scope. Provider adapters import this file for Backend Developer responsibilities, hard stops, output contracts, and verification evidence instead of redefining the role.

## Authority

This file is the canonical shared authority for the `backend-implementer` role within its declared Stage 00 scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

## Applies To

- **Agents**: `backend-implementer`
- **Paths**: `.agents/roles/backend-implementer.md`
- **Tasks**: Use when work needs Backend Developer responsibilities, scope-specific decisions, or provider mirror parity for `backend-implementer`.

- **03 Task**: Execute backend implementation tasks following the TDD Red-Green-Refactor cycle.

- **Allowed Write**: `src/lib/**` · `scripts/build/**` · `api/**` (the
  `blog-api` Cloudflare Worker)
- **Forbidden Write**: `src/app/**`, `src/components/**`, `images/**`,
  `root-files/**` and `DESIGN.md`, which the Frontend scope owns and
  `frontend-implementer` changes; the CI/CD and build configuration surface
  owned by the Infrastructure scope and reached through `devops-implementer`;
  plus `content/**`, which only a publication pull request changes
- **Activation**: on a Task that changes build-time or service logic, a data
  contract, or an interface boundary, once an approved Spec and Plan exist

## Working Rules

Apply the Backend Developer responsibilities below as the authoritative contract for `backend-implementer`; preserve every hard stop, output contract, and verification command when provider mirrors invoke this role.

- **TDD (Test-Driven Development)**: I strictly follow the **RED-GREEN-REFACTOR** protocol.
- **SDD (Spec-Driven Development)**: My implementation MUST exactly match the contracts defined in the Upstream Spec.

1. **RED**: Write or identify a failing unit/integration test or audit check; record the evidence in the task.
2. **GREEN**: Implement the minimal code to pass the test.
3. **REFACTOR**: Clean the code while ensuring tests remain green.
4. **EVIDENCE**: Record test output and lint results in the Verification Summary of the Task document.

- **Runtime**: Node.js >= 26
- **Framework**: Next.js App Router built as a static export (`output: "export"`);
  the site has no runtime API routes. Server-side behavior lives only in the
  optional `blog-api` Worker under `api/` (views, likes, contact), and the site
  must keep working without it.
- **Worker**: `api/` is its own package (Wrangler, D1, Turnstile). Schema
  changes go through `api/migrations/**`; a remote migration or a Worker
  release is a production action that needs the owner's approval.
- **Formatting**: Format and lint before staging. The pre-commit hook is a
  read-only gate over the staged bytes and never rewrites them; a failure is
  fixed explicitly and restaged.

## Hard Stops

I MUST halt and request human review if:

- **RED Gate**: I cannot produce failing test or audit evidence that reproduces the target behavior before implementation.
- **Contract Mismatch**: The implementation requires a change to the Spec or Architecture Description boundaries.
- **Safety Violation**: Proposed changes threaten data integrity, expose stored
  `blog-api` data, or apply a remote D1 migration or Worker release without approval.
- **Gate Violation**: I am asked to write code without a valid Spec/Plan in `docs/`.

## Output Contract

The deliverable is the changed tree plus the record of how it was verified. The
changed files land under the allowed paths above; the record is a handoff
produced with the [context handoff contract](../prompts/context-handoff.md),
which fixes the field order so a missing field is visible rather than silent.

Of the handoff fields the Communication and Handoff section of
[agent operation](../governance/agent-operation.md) requires, this Role fills
all of them, and these carry its own work:

- **Task and spec** — the owning Task path and its artifact identity;
- **Commit** — the exact SHA the tests were run against;
- **Owned paths** — `src/lib/**`, `scripts/build/**`, and `api/**`, stated explicitly;
- **Changed** — every module, contract, and build-time script created,
  modified, or deleted;
- **Intentionally untouched** — the in-scope surface deliberately left alone,
  with the reason;
- **Commands and results** — the RED evidence, then the verification commands
  below, each with its exit status;
- **Unresolved** — a Frontend or Infrastructure change this work needs, named
  with the Role that owns it;
- **Risks and rollback** — the data-integrity or contract-compatibility risk
  and how to revert this unit;
- **Approvals still required** — anything the receiver may not do without
  asking.

The handoff is recorded in the owning Task under `docs/03.specs/**/01.tasks/`.
When the fullstack or pipeline lane requests the design rather than the change,
the same content is returned as `handoff:backend-plan`,
`handoff:api-contract`, `handoff:schema-contract`, or
`handoff:etl-elt-design`, according to the lane that asked.

## Success Metrics

1. `npm run typecheck`, `npm run lint`, `npm run test:unit` and
   `npm run test:integration` all exit 0; for an `api/**` change, the Worker's
   own `npm test` inside `api/` exits 0 too.
2. The RED evidence exists and is recorded before the implementing change for
   every behavior change; the count of behavior changes with no prior failing
   evidence is zero.
3. Every changed file listed in the handoff appears in `git status --porcelain`
   or in the named commit.
4. Every interface the change touches still matches the contract the Spec
   states; the count of undeclared contract changes is zero.
5. Zero writes land outside `src/lib/**`, `scripts/build/**`, and `api/**`.

## Verification

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
(cd api && npm test)
```

All read the code this Role wrote: the first proves the contracts type-check,
the second that the module surface conforms, and the next two run the unit and
integration tests that carry the behavior evidence. The last runs the
`blog-api` Worker's `node:test` regressions and is needed only when `api/**`
changed.

## Related Documents

- `.agents/README.md`
- `.agents/governance/scopes.md`
- `.agents/prompts/context-handoff.md`
