---
name: "component-patterns"
description: "Frontend component composition and state patterns for the `fullstack-website` harness. Use when designing or changing frontend components or their state."
metadata:
  title: "Component Patterns"
  version: "1.6.5"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-COMPONENT-PATTERNS"
---

# Component Patterns

## Trigger

### When to Use

This shared skill contract owns the `component-patterns` procedure. `.claude/skills/component-patterns` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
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
  `src/components/BlogShell.tsx` and `tests/unit/content-loader.unit.test.ts`,
  which tests its search query function.
- Root `DESIGN.md`, whose tokens and component conventions a redesign or new
  component keeps unless an approved exception says otherwise.
- The current Task's approved scope for any component write; this skill grants
  no write approval.

Take the existing component, its consumers and user interaction. Find the owner
of each value before proposing a reusable abstraction. Keep server-derived
content separate from client interaction state and preserve static export.

Worked boundary: search in BlogShell:

Read `src/components/BlogShell.tsx` and `src/lib/client-search.ts`. `locale`
arrives as a typed prop. Palette state, query, loaded index and recent searches
are client state. The effect fetches the active locale's index when the palette
opens and ignores completion after cleanup, so an obsolete request cannot update
state. A failed load is silent: there is no error or retry branch.

A child that only displays a result should receive the result and callbacks,
not load a second search index or copy mutable query state. Preserve the
locale check on the loaded index and accessible names. Do not move filesystem
reads or secrets into the client bundle or add a server API solely to share
state. Extract a component only when a repeated responsibility justifies it.

Ad consent has one owner: read it with `useAdConsent()` from `src/components/AdConsent.tsx`, never
from a local copy, and render no ad script without it. Withdrawal reloads the page to drop a loaded
script. Check a change with
`npm test -- tests/unit/ad-consent.unit.test.tsx tests/unit/editorial-ad-slot.unit.test.tsx`.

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
  existing state branches and accessible names preserved.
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
npm test -- tests/unit/content-loader.unit.test.ts
npm run typecheck
```

The named test covers the search query function; no unit test renders `BlogShell`.
Add focused cases when a change relies on its behavior; otherwise record it
unverified. The type check covers the changed component's props. Verify empty
results, a failed index load and a locale switch; a snapshot alone does not prove
the effect cleanup or keyboard interaction.

### Limits

Completion covers a passing named test and type check for the changed
component and an explicit list of verified and unverified states (empty
results, failed index load, locale switch). The next step belongs
to the `fullstack-website` lane that loaded these patterns.
