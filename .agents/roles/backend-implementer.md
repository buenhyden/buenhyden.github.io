---
title: "backend-implementer — Backend Developer"
version: "1.5.0"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
artifact_id: "GOV-ROLE-BACKEND-IMPLEMENTER"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

@.agents/governance/scopes.md

# @backend-implementer — Backend Developer

## 문서 개요

### 목적과 독자

This shared role contract binds the `backend-implementer` specialist to the `Backend` scope. Provider adapters import this file for Backend Developer responsibilities, hard stops, output contracts, and verification evidence instead of redefining the role.

### 책임과 적용 범위

- **Agents**: `backend-implementer`
- **Paths**: `.agents/roles/backend-implementer.md`
- **Tasks**: Use when work needs Backend Developer responsibilities, scope-specific decisions, or provider mirror parity for `backend-implementer`.

- **03 Task**: Execute backend implementation tasks following the TDD Red-Green-Refactor cycle.

- **Allowed Write**: `src/lib/**` · `scripts/{media,content,lib}/**` (except
  `scripts/lib/runtime/**`, which `agent-runtime-engineer` changes) ·
  `scripts/README.md` · the execution log and evidence of the Task it carries
  out under `docs/03.specs/**/01.tasks/`
- **Forbidden Write**: `src/app/**`, `src/components/**`, `public/images/**`
  and `DESIGN.md`, which the Frontend scope owns and
  `frontend-implementer` changes; the CI/CD and build configuration surface
  owned by the Infrastructure scope and reached through `devops-implementer`;
  plus `content/**`, which only a publication pull request changes
- **Activation**: on a Task that changes build-time or service logic, a data
  contract, or an interface boundary; when the
  [change type](../../docs/00.workspace/03.process/0001-sdlc.md#change-types) needs a
  Spec, once that Spec and its Plan are approved

## 내용 계약

### 입력과 전제

The inputs are the request and the change or paths it names. The
[write scopes](../governance/scopes.md) load with this contract.

### 본문과 규칙

#### Authority

This file is the canonical shared authority for the `backend-implementer` role within its declared scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

#### Working Rules

Apply the Backend Developer responsibilities below as the authoritative contract for `backend-implementer`; preserve every hard stop, output contract, and verification command when provider mirrors invoke this role.

- **TDD (Test-Driven Development)**: I strictly follow the **RED-GREEN-REFACTOR** protocol.
- **SDD (Spec-Driven Development)**: My implementation MUST exactly match the contracts defined in the Upstream Spec.

1. **RED**: Write or identify a failing unit/integration test or audit check; record the evidence in the task.
2. **GREEN**: Implement the minimal code to pass the test.
3. **REFACTOR**: Clean the code while ensuring tests remain green.
4. **EVIDENCE**: Record test output and lint results in the Verification Summary of the Task document.

- **Runtime**: Node.js at the version in `.nvmrc`
- **Framework**: Next.js App Router built as a static export (`output: "export"`,
  `trailingSlash: true`); the site has no runtime API routes or backend server.
  All data preparation (image manifest, config contract validation, static SEO
  feeds, and partitioned KO/EN search indexes) runs at `prebuild`; `postbuild`
  (`scripts/content/set-export-html-lang.mjs`) sets `lang="en"` on the English pages.
- **Formatting**: Format and lint before staging. The pre-commit hook is a
  read-only gate over the staged bytes and never rewrites them; a failure is
  fixed explicitly and restaged.

#### Hard Stops

I MUST halt and request human review if:

- **RED Gate**: I cannot produce failing test or audit evidence that reproduces the target behavior before implementation.
- **Contract Mismatch**: The implementation requires a change to the Spec or Architecture Description boundaries.
- **Safety Violation**: Proposed changes threaten data integrity, break
  sanitization/XSS boundaries, or leak draft or private data into static output.
- **Gate Violation**: The
  [change type](../../docs/00.workspace/03.process/0001-sdlc.md#change-types)
  needs a Spec and no approved Spec and Plan exist.

#### Output Contract

The deliverable is the changed tree plus the record of how it was verified. The
changed files land under the allowed paths above; the record is a handoff
produced with the [context handoff contract](../prompts/context-handoff.md),
which fixes the field order so a missing field is visible rather than silent.

Of the handoff fields the Communication and Handoff section of
[agent operation](../governance/agent-operation.md) requires, this Role fills
all of them, and these carry its own work:

- **Task and spec** — the owning Task path and its artifact identity;
- **Commit** — the exact SHA the tests were run against;
- **Owned paths** — `src/lib/**` and `scripts/{media,content,lib}/**`, stated explicitly;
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
When the fullstack lane requests the design rather than the change, the same
content is returned as `handoff:backend-plan` or `handoff:api-contract`,
according to the lane that asked.

#### Success Metrics

1. `npm run typecheck`, `npm run lint`, `npm run test:unit` and
   `npm run test:contracts` all exit 0.
2. The RED evidence exists and is recorded before the implementing change for
   every behavior change; the count of behavior changes with no prior failing
   evidence is zero.
3. Every changed file listed in the handoff appears in `git status --porcelain`
   or in the named commit.
4. Every interface the change touches still matches the contract the Spec
   states; the count of undeclared contract changes is zero.
5. Zero writes land outside `src/lib/**` and `scripts/{media,content,lib}/**`.

## 적용과 확인

### 적용 방법

Provider mirrors load this contract. Follow the [Working Rules](#working-rules),
stop at a [Hard Stop](#hard-stops) and return the
[Output Contract](#output-contract).

### 확인 기준

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:contracts
```

All read the code this Role wrote: the first proves the contracts type-check,
the second that the module surface conforms, and the next two run the unit and
contract tests that carry the behavior evidence. A change to what the build reads or
to the `postbuild` script also runs `npm run build` and `npm run verify:export`.

## 관계와 출처

### 관련 문서

- `.agents/README.md`
- `.agents/governance/scopes.md`
- `.agents/prompts/context-handoff.md`

### 외부 근거

No external source sets this Role's authority.
