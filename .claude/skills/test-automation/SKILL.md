---
name: "test-automation"
description: "A test automation pipeline in which qa-engineer owns strategy, implementation, focused execution, integration and boundary checks, and risk-based coverage analysis while qa-reviewer provides an independent read-only review. Use this skill for requests like 'automate tests', 'write test code', 'create unit tests', 'write integration tests', 'analyze test coverage', 'create a test strategy', 'define the test commands CI should run', and 'design test pyramid'. CI workflow edits belong to devops-implementer; E2E/UI browser execution and load-test execution remain outside this skill."
metadata:
  title: "Test Automation — Test Automation Pipeline"
  version: "2.8.1"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-TEST-AUTOMATION"
---

# Test Automation — Test Automation Pipeline

## Trigger

### When to Use

This shared skill contract owns the `test-automation` procedure. `.claude/skills/test-automation` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/test-automation/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

Trigger Tests:

Positive and negative trigger cases live in [`references/trigger-tests.md`](references/trigger-tests.md). Read them when changing the `description` or when this Skill fires on work it should decline.

### When Not to Use

E2E/UI browser execution and load-test execution are outside this skill. It
does not replace a required quality gate: the focused commands under Checks
stand beside the gate the current acceptance criteria select, and a denied
command is never reshaped or composed to get around the denial. `qa-reviewer`
accepts or rejects evidence and does not fix the tested tree.

## Procedure

### Steps

The user's target code, with optional tech stack, constraints (coverage
targets, CI platform, time) and existing tests or coverage reports, packaged as
`handoff:test-input`, plus the approved test-source paths `qa-engineer` may
change and the gate the current acceptance criteria require.

The `qa-engineer` executes the requested test lane and hands the resulting
evidence to `qa-reviewer` for an independent, read-only review.

| Skill                | Path                                           | Executor    | Role                                                                                                     |
| -------------------- | ---------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| test-design-patterns | `.agents/skills/test-design-patterns/SKILL.md` | qa-engineer | Boundary value analysis, equivalence partitioning, state transition, pairwise, risk-based prioritization |
| mocking-strategy     | `.agents/skills/mocking-strategy/SKILL.md`     | qa-engineer | Mock/Stub/Spy/Fake selection, per-layer mocking, anti-pattern prevention                                 |

| Strategy      | Method                               | Purpose                                                                 |
| ------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| Handoff-based | `handoff:<label>` via agent messages | Share test design and review artifacts without repository scratch files |
| Message-based | orchestrator relays to an agent      | Key information, fix requests                                           |
| Task-based    | owning Task progress                 | Progress tracking, dependency management                                |

Runtime and Handoff Acceptance:

Map delegation and targeted messages to the active runtime's available,
authorized primitives. The controller records progress in the owning Task;
missing native support is an adapter gap, not an invented successful call.
Accept a handoff only when its label, source revision, scoped paths, actual
outputs, required checks and unresolved items agree. A label alone is not
proof. Required failed/skipped/unavailable work blocks final acceptance;
retain useful partial results without calling the requested workflow complete.

Execution Mode:

**Execution and review pair** — `qa-engineer` performs the selected lane;
`qa-reviewer` independently evaluates its evidence.

| User Request Pattern             | Execution Mode            | Roles                     |
| -------------------------------- | ------------------------- | ------------------------- |
| "Automate tests", "Full testing" | **Full Pipeline**         | qa-engineer + qa-reviewer |
| "Write unit tests only"          | **Unit Test Mode**        | qa-engineer + qa-reviewer |
| "Write integration tests only"   | **Integration Test Mode** | qa-engineer + qa-reviewer |
| "Analyze coverage"               | **Coverage Mode**         | qa-engineer + qa-reviewer |
| "Create test strategy only"      | **Strategy Mode**         | qa-engineer + qa-reviewer |

**Leveraging Existing Files**: If the user provides existing test code or
coverage reports, pass their original paths or contents to the relevant agent
and skip the corresponding step.

Agent Composition:

| Agent       | File                           | Role                                                  |
| ----------- | ------------------------------ | ----------------------------------------------------- |
| qa-engineer | `.agents/roles/qa-engineer.md` | Strategy, test changes, execution, boundary, coverage |
| qa-reviewer | `.agents/roles/qa-reviewer.md` | Independent read-only test-quality acceptance         |

Workflow:

Phase 1: Preparation (Performed directly by Orchestrator):

1. Extract from user input:
   - **Target Code**: Codebase or module to test
   - **Tech Stack** (optional): Language, framework, existing test tools
   - **Constraints** (optional): Coverage targets, CI platform, time constraints
   - **Existing Tests** (optional): Already written test code
2. Package the scope and source references as `handoff:test-input`.
3. If existing files are available, pass their original paths or contents and skip the corresponding phase.
4. Determine **execution mode** based on the scope of the request (see the Execution Mode table above).

Phase 2: Execution and Independent Review:

| Order | Task                                 | Assignee    | Dependency            | Deliverable           |
| ----- | ------------------------------------ | ----------- | --------------------- | --------------------- |
| 1     | Strategy, implementation, and checks | qa-engineer | `handoff:test-input`  | `handoff:qa-evidence` |
| 2     | Independent read-only review         | qa-reviewer | `handoff:qa-evidence` | `handoff:qa-review`   |

`qa-engineer` may execute unit and integration sub-lanes in parallel when their
write scopes do not overlap. The Role still owns the combined strategy,
coverage interpretation, and evidence. `qa-reviewer` must not edit the tested
tree and returns findings to `qa-engineer` rather than fixing them directly.

Phase 3: Integration and Final Deliverables:

1. Check all required handoffs and approved test-source changes against the
   runtime/handoff acceptance contract. Distinguish generated, executed and
   independently accepted cases; required skipped checks block completion.
2. Verify all CRITICAL and HIGH review findings have been addressed
3. Report the final summary to the user

Examples:

Normal Flow:

**Prompt**: "Add tests for the client search in `src/lib/client-search.ts`. Its edge cases are not fully covered."
**Expected Result**:

- Strategy: Vitest with the existing suite layout, risk-based priorities
- Unit: Missing cases such as an empty query, under `tests/unit/`
- Integration: Only when the change crosses the generated search index, under `tests/integration/`
- Coverage: Per-module gap analysis, P0/P1 additional test suggestions
- Review: Full consistency verification across all items

Existing File Utilization Flow:

**Prompt**: "Current test coverage is 40% and I want to get it to 80%" + code/tests attached
**Expected Result**:

- Start in coverage mode, analyze current gaps
- Establish additional test plan with risk-based priorities
- Phased improvement roadmap (40% -> 60% -> 80%)

Error Flow:

**Prompt**: "Write test code for this function" (only one function provided)
**Expected Result**:

- Switch to unit test mode
- Write boundary value, normal/abnormal case tests for the function
- Provide tests immediately using basic AAA pattern even without a strategy

### Failure Handling

| Error Type                   | Strategy                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Code inaccessible            | Return a proposed test design with assumptions; generated cases remain unexecuted and cannot prove behavior |
| Test framework not installed | Provide test code with installation guide                                                                   |
| Agent failure                | Retry once within budget; missing required QA evidence or independent review blocks acceptance              |
| CRITICAL or HIGH in review   | Request fix from relevant agent -> rework -> re-verify (up to 2 times)                                      |
| Coverage tool cannot run     | Report coverage unmeasured and the tool failure; list observed static gaps without inventing a percentage   |

Resume Boundary:

Apply [the common resume decision](../../../.agents/governance/agent-operation.md#resume-decision)
at provider/session or write-owner transitions. It invokes the handoff validation
Skill and stops writes on exits 3/4/2; PASS preserves this procedure's own gates.

Retain selected test sources and required independent QA. Proposed tests remain unexecuted until observed; partial coverage or unavailable tools cannot become acceptance.

## Outputs

### Artifacts

`handoff:qa-evidence` from `qa-engineer` (strategy, test changes, executed
commands and coverage interpretation), `handoff:qa-review` from `qa-reviewer`,
the approved test-source changes, and the final summary reported to the user.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

A test skill is verified by running tests. Select the gate required by the current
acceptance criteria and check actual provider policy and existing session approval.
If the required command is denied without existing authorization, request that
exact permission and record the decision. Never reshape or compose commands to
bypass a denial. The following focused commands do not replace a required gate:

```bash
npm run test
npm run test:unit
npm run test:integration
```

### Limits

Completion covers handoffs and test-source changes that pass the runtime/handoff
acceptance contract, with every CRITICAL and HIGH finding addressed and
an independent review from `qa-reviewer` recorded. Generated but unexecuted
cases, skipped required checks and unmeasured coverage stay open and return to
`qa-engineer`.
