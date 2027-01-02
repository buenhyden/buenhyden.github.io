---
name: "mocking-strategy"
description: "Guidance for choosing real integrations, fakes, and mocks in the local test pyramid. Use when choosing between real dependencies, fakes and mocks for a test."
metadata:
  title: "Mocking Strategy"
  version: "1.6.1"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-MOCKING-STRATEGY"
---

# Mocking Strategy

## Trigger

### When to Use

This shared skill contract owns the `mocking-strategy` procedure. `.claude/skills/mocking-strategy` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/mocking-strategy/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

This is a selection guide for test doubles, loaded by `qa-engineer` in the
`test-automation` pipeline. It does not own the test strategy, test execution
or independent review; those stay with `test-automation`, `qa-engineer` and
`qa-reviewer`. It is not a reason to use live credentials or services in a local
unit test, or to mock the subject under test until failures disappear.

## Procedure

### Steps

- The behavior under test and each external boundary it crosses.
- The actual local implementation of each boundary that a fake or stub would
  replace, so the same contract can run against both.
- Synthetic data and isolated temporary directories for the test.

Take the behavior under test and each external boundary. Select a double only
when its isolation benefit outweighs the risk of replacing the behavior being
verified.

| Choice           | Use                                                    | Avoid                                                   |
| ---------------- | ------------------------------------------------------ | ------------------------------------------------------- |
| Real integration | Semantics owned by Git, filesystem or parser           | Live credentials/services for a local unit test         |
| Stub             | Fixed input/response branch                            | Pretending it proves real transport behavior            |
| Fake             | Small stateful in-memory substitute                    | Reimplementing production logic without contract checks |
| Spy              | Observing a meaningful side effect                     | Asserting every internal call order                     |
| Mock             | Required interaction at an unstable/expensive boundary | Mocking the subject until failures disappear            |

Example: a rename audit needs a temporary real Git repository to prove that a
move is paired with its old path. Stubbing Git to return the desired rename
would miss a wrong pathspec. Test unavailable Git or timeout separately through
the command boundary. Use synthetic data and isolated temporary directories.

### Failure Handling

When a double's isolation benefit does not outweigh the risk of replacing the
behavior being verified, use the real local integration instead. When a fake
accepts a wrong response shape or error that the actual local implementation
rejects, the fake has drifted: fix the fake or the contract check before
trusting tests that use it. When the shared contract cannot be run against the
actual implementation, report that boundary as unverified to the test owner.

## Outputs

### Artifacts

- A choice of real integration, stub, fake, spy or mock for each boundary.
- A report of which boundary is real, which is substituted and what the tests
  cannot establish, consumed by `qa-engineer` and the `test-automation`
  pipeline.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Run the same relevant success/error contract against the fake and the actual
local implementation when practical. Include a wrong response shape and an
error; a fake that accepts what production rejects has drifted. Report which
boundary is real, which is substituted and what the tests cannot establish.

### Limits

Completion means every substituted boundary has passed the shared
success/error contract against the actual local implementation, or is reported
as not established. Test strategy, execution and independent review stay
with the `test-automation` pipeline (`qa-engineer`, then `qa-reviewer`).
