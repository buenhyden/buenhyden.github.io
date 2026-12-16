---
name: "component-patterns"
description: "Frontend component composition and state patterns for the `fullstack-website` harness. Use when designing or changing frontend components or their state."
metadata:
  title: "Component Patterns"
  version: "1.6.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-COMPONENT-PATTERNS"
---

# Component Patterns

## Trigger

### When to Use

This shared skill contract owns the `component-patterns` procedure. `.claude/skills/component-patterns` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills.
- **Paths**: `.agents/skills/component-patterns/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

These patterns support the `fullstack-website` frontend-architecture lane; they
do not replace that harness's planning, API design, implementation, QA, release
or security lanes, or the approved implementation scope those lanes require.
They do not justify moving filesystem reads or secrets into the client bundle,
adding a server API solely to share state, or giving up static export. A
reusable abstraction without a repeated responsibility is out of scope.

## Procedure

### Steps

- The existing component, its consumers and the user interaction it serves.
- The component source and its unit test, such as
  `src/components/surfaces/search/SearchSurface.tsx` and
  `tests/unit/components/surfaces/search/SearchSurface.unit.test.tsx`.
- Root `DESIGN.md`, whose tokens and component conventions a redesign or new
  component keeps unless an approved exception says otherwise.
- The current Task's approved scope for any component write; this skill grants
  no write approval.

Take the existing component, its consumers and user interaction. Find the owner
of each value before proposing a reusable abstraction. Keep server-derived
content separate from client interaction state and preserve static export.

Worked boundary: SearchSurface:

Read `src/components/surfaces/search/SearchSurface.tsx` and its unit
test. `language`, `defaultLanguage`, `pageText` and `sectionText` arrive as typed
props. Query, loaded engine, load status and retry version are client state;
URL query changes synchronize through the existing effect. The loading effect
ignores completion after cleanup so an obsolete request cannot update state.

A child that only displays a result should receive the result and callbacks,
not own a second search engine or copy mutable query state. Preserve the
loading/error/retry branches and accessible names. Do not move filesystem
reads or secrets into the client bundle or add a server API solely to share
state. Extract a component only when a repeated responsibility justifies it.

### Failure Handling

When the owner of a value cannot be identified, stop before proposing the
reusable abstraction and report the unresolved value. When the named unit test
or the type check selected by the web workflow fails, the component change is
not ready; return it to its implementer instead of relying on a snapshot. A
guarantee that the named test does not cover, and for which no focused case was
added, is recorded unverified in the handoff rather than claimed.

## Outputs

### Artifacts

- A component boundary that names the owner of each value and separates typed
  server-derived props from client interaction state.
- The changed component, when the approved scope allows it, with its
  loading/error/retry branches and accessible names preserved.
- The test and type-check results plus any guarantee recorded unverified, for
  the `fullstack-website` frontend-architecture lane and its reviewers.

### Handoff

Related documents:

- `.agents/skills/fullstack-website/SKILL.md` — loads these patterns in its
  frontend-architecture lane
- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

```bash
npm test -- tests/unit/components/surfaces/search/SearchSurface.unit.test.tsx
npm run typecheck
```

The named test covers existing interactions, not every URL-sync or stale-promise
case. Add focused cases when a change relies on those guarantees; otherwise
record them unverified. The type check covers the changed component's props. Verify empty results, loading, failed load/retry and changed URL query;
a snapshot alone does not prove the effect cleanup or keyboard interaction.

### Limits

Completion covers a passing named test and type check for the changed
component and an explicit list of verified and unverified states (empty
results, loading, failed load/retry, changed URL query). The next step belongs
to the `fullstack-website` lane that loaded these patterns.
