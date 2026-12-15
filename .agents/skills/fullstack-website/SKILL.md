---
name: "fullstack-website"
description: "Active fullstack website development harness orchestrator for product planning, UX, frontend architecture, frontend implementation, backend/API design, QA, release, and security review. Use for website-specific feature delivery planning and approved implementation."
metadata:
  title: "Fullstack Website — Development Harness"
  version: "1.9.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-FULLSTACK-WEBSITE"
---

# Fullstack Website — Development Harness

## Trigger

### When to Use

This active skill defines the orchestrator workflow for the `fullstack-website` harness. It is website-specific and static-export aware, with explicit product, UX, frontend, backend/API, QA, release, and security review lanes.

- **Agents**: Stage 00 agents routed through an active fullstack website workflow.
- **Paths**: `.agents/skills/fullstack-website/SKILL.md`, an approved executing Spec package when required, and approved web implementation surfaces.
- **Tasks**: Use when a request needs website feature planning, UX design, React/Next.js implementation planning, API contract design, QA, release evidence, and security review.

### When Not to Use

This skill is the workspace's only fullstack harness. Do not introduce a
second general web-application harness for SaaS, CRUD, admin, or authentication
work; extend this workflow only when the workspace itself gains that scope.

- Do not mutate `content/**` (published posts arrive only by a publication pull
  request), credentials, or deployment state from this skill.
- Site redesigns and feature changes are this harness's main work: keep
  published URLs, post rendering, and the static export stable unless the
  approved scope changes them.

## Procedure

### Steps

The request with its users, business context and approval boundaries; the
current Requirement and Architecture owners' decisions; an executing Spec
package when required; `DESIGN.md` when UI or layout changes; and the approved
implementation scope. External deployment additionally needs an explicit
deployment approval.

- Read `DESIGN.md` before visual or layout work when the task touches UI/UX.
- Preserve static-export compatibility and existing Next.js validation gates.
- Treat web implementation as gated by current Requirement and Architecture owners, an executing Spec package when required, and the validation ladder.
- Keep release and deployment output as evidence unless an explicit deployment approval exists.

Execution Mode:

Execute a Lane locally or delegate it to an eligible registered Agent while
preserving static export and public-runtime safety.

Lane Composition:

| Lane                    | Purpose                                                                                                  | Inputs                                                                                                                            | Outputs                                            | Eligible Executors                            | Gate                                                                                                                                                                               |
| :---------------------- | :------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------- | :-------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| product-planning        | Define feature value, scope, acceptance, and constraints.                                                | Request, users, business context, and approval boundaries.                                                                        | `handoff:feature-brief`                            | process-analyst, product-feedback-synthesizer | Brief states acceptance criteria, out-of-scope work, and approvals.                                                                                                                |
| ux-design               | Design user flow, wireframe, accessibility, and visual fit.                                              | `handoff:feature-brief` and `DESIGN.md` when UI or layout changes.                                                                | `handoff:wireframe-and-ux`                         | info-architect, frontend-implementer          | UX plan addresses accessibility, responsive constraints, and design-system fit.                                                                                                    |
| frontend-architecture   | Define component boundaries, routes, state, data flow, and design tokens.                                | `handoff:wireframe-and-ux` and `handoff:feature-brief`.                                                                           | `handoff:implementation-architecture`              | architect, frontend-implementer               | Architecture preserves static-export constraints and rollback notes.                                                                                                               |
| backend-api-design      | Define API or fixture contracts, errors, and security constraints.                                       | `handoff:implementation-architecture` and `handoff:feature-brief`.                                                                | `handoff:api-contract`                             | architect, backend-implementer                | Contract states boundary, error model, and public-runtime constraints.                                                                                                             |
| frontend-implementation | Plan the frontend patch and, within an approved implementation scope, apply it.                          | `handoff:implementation-architecture` and `handoff:wireframe-and-ux`.                                                             | `handoff:frontend-plan`                            | frontend-implementer                          | Writes stay inside the approved scope and the Frontend paths such as `src/app/**`, `src/components/**`, and `images/**`; typecheck and lint exit 0.                                |
| backend-implementation  | Plan the backend, build-script, or fixture patch and, within an approved implementation scope, apply it. | `handoff:api-contract` and `handoff:implementation-architecture`.                                                                 | `handoff:backend-plan`                             | backend-implementer                           | Writes stay inside the approved scope and `src/lib/**`, the [build generators](../../../scripts/build/README.md), or `api/**`; typecheck, lint, and unit/integration tests exit 0. |
| qa-verification         | Plan the verification ladder, write the tests, and run the focused checks.                               | `handoff:feature-brief`, `handoff:frontend-plan`, and `handoff:backend-plan`.                                                     | `handoff:verification-plan`, `handoff:qa-evidence` | qa-engineer                                   | Every acceptance criterion maps to a test or command with its exit status; a failure is routed to its implementer, never rewritten.                                                |
| qa-acceptance           | Independently accept or reject the QA evidence without writing.                                          | `handoff:verification-plan` and `handoff:qa-evidence`.                                                                            | `handoff:qa-review`                                | qa-reviewer                                   | Verdict is read-only and comes from a reviewer other than the QA author; a rejection returns to its owning lane.                                                                   |
| release-engineering     | Prepare release evidence, preview gates, and rollback notes.                                             | `handoff:frontend-plan`, `handoff:backend-plan`, `handoff:api-contract`, and `handoff:qa-review`.                                 | `handoff:deploy-and-rollback`                      | devops-implementer                            | Release evidence is complete and no external deployment occurs without approval.                                                                                                   |
| security-review         | Review secret exposure, dependency risk, and public-runtime safety.                                      | `handoff:feature-brief`, `handoff:frontend-plan`, `handoff:backend-plan`, `handoff:qa-review`, and `handoff:deploy-and-rollback`. | `handoff:implementation-review`                    | security-analyst                              | Findings are resolved or explicitly dispositioned before completion.                                                                                                               |

A change that does not touch the frontend or backend records that lane as not
applicable in its handoff rather than producing an empty patch. Without an
approved implementation scope, both implementation lanes return the plan only.

Extension Skills:

A lane executor loads its own support skill when the lane calls for one:

- frontend-architecture → `component-patterns` skill
- backend-api-design, security-review → `api-security-checklist` skill

Both skills name this harness as the workflow they support, so the reference runs
in both directions; a support skill no lane loads is unreachable and is retired
rather than left in the library.

Workflow:

1. **Feature Brief**: capture value, users, acceptance criteria, out-of-scope items, and approval gates.
2. **Wireframe and UX**: align interaction, accessibility, responsive constraints, and design-system fit.
3. **Architecture**: define components, routes, data flow, static export constraints, and rollback notes.
4. **API Contract**: define backend/API or fixture boundary, error model, and security constraints.
5. **Implementation**: `frontend-implementation` and `backend-implementation` apply the smallest approved patch under web implementation gates.
6. **Test**: `qa-verification` runs the relevant lint, typecheck, unit, browser, build, and export checks; `qa-acceptance` accepts or rejects that evidence independently.
7. **Deploy and Rollback**: prepare release notes and rollback evidence without external deployment unless approved.
8. **Review**: capture QA and security findings before completion.

### Failure Handling

Maintenance Gate:

Keep `fullstack-website` active only while its current Lane contract and
focused validator remain current. The focused validator,
`validate-agent-imports.mjs`, verifies that the Skill and the Roles it names
still resolve. No
representative evaluation is recorded for this harness; the harness membership
audit reports that as a gap, not a failure (see
`.agents/evaluations/README.md`).

Resume Boundary:

Apply [the common resume decision](../../governance/agent-operation.md#resume-decision)
at provider/session or write-owner transitions. It invokes the handoff validation
Skill and stops writes on exits 3/4/2; PASS preserves this procedure's own gates.

Retain the approved implementation paths and relevant QA/security gates. Resume only the unfinished phase; release evidence never substitutes for deployment approval.

Failure Modes:

What this Skill is most likely to get wrong, and what the repository says when it
does. Each symptom below is a message or finding code a named check actually emits.

| Symptom                                                  | Cause                                                                                                    | Resolution                                                                                                                                                                                                                 |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:smoke` or `npm run quality:gate` is denied | The active provider or operator policy denies the exact requested entrypoint.                            | Check the current denial and existing session approval first. If authorization is absent, request the exact required permission and record the decision in the Task. Never reshape or compose commands to bypass a denial. |
| Broken destinations from `validate:internal-links`       | A route or link assumes a server runtime the static export does not produce.                             | Keep the route statically reachable, or report the constraint instead of weakening the export.                                                                                                                             |
| A Lane gate in the table above is unmet                  | A lane produced its handoff without satisfying its own gate.                                             | Return to that lane. A later lane consuming an unsatisfied handoff is how a gap reaches release evidence.                                                                                                                  |
| Asked to deploy, or to mutate `content/**`               | Out of scope without an explicit deployment approval, and posts change only by publication pull request. | Produce the release evidence and stop at the approval boundary.                                                                                                                                                            |

## Outputs

### Artifacts

Output Handoffs:

| Artifact                              | Purpose                                                                     |
| :------------------------------------ | :-------------------------------------------------------------------------- |
| `handoff:feature-brief`               | Value, scope, acceptance, and constraints.                                  |
| `handoff:wireframe-and-ux`            | UX, accessibility, and layout plan.                                         |
| `handoff:implementation-architecture` | Component, route, data-flow, and static-export plan.                        |
| `handoff:api-contract`                | API, fixture, and error contract.                                           |
| `handoff:frontend-plan`               | Frontend implementation plan and, within approved scope, its applied patch. |
| `handoff:backend-plan`                | Backend/API or fixture plan and, within approved scope, its applied patch.  |
| `handoff:verification-plan`           | Verification plan and command ladder.                                       |
| `handoff:qa-evidence`                 | Tests, commands with exit status, and coverage read as risk.                |
| `handoff:qa-review`                   | Independent read-only QA acceptance verdict.                                |
| `handoff:deploy-and-rollback`         | Release gate and rollback notes.                                            |
| `handoff:implementation-review`       | QA and security review evidence.                                            |

Implementation changes go directly to approved source paths. Persist a
change-local contract only in an approved executing Spec package.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/harness.md`
- `docs/00.workspace/04.quality/0002-quality.md`

## Verification

### Checks

These are the implementation Lane gates for an approved patch under `src/**`,
the [build generators](../../../scripts/build/README.md) or `config/**`:

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
```

A change under `api/**` also runs the `blog-api` Worker's own tests with
`(cd api && npm test)`. Release readiness adds `npm run build:ci` and
`npm run verify:export`, selected through the quality policy.

Only when this Skill's own definition, resources or projection change:

```bash
node scripts/validation/validate-agent-imports.mjs
```

### Limits

The first checks show that an approved patch passes its implementation Lane
gates; the definition checks show that the Lane contract and agent imports
hold. Neither replaces a lane gate or a deployment approval.
Completion needs every security finding resolved or explicitly dispositioned.
An unmet lane gate returns to its owning lane, and external deployment stays
with the owner of the deployment approval.
