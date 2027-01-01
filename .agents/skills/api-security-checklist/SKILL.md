---
name: "api-security-checklist"
description: "Security checklist for API design and implementation in the `fullstack-website` harness. This repository ships a static export with no API server, so use it when a change adds or reviews an endpoint, its authentication or its input handling, or a public static data file such as the search index."
metadata:
  title: "API Security Checklist"
  version: "1.6.7"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-API-SECURITY-CHECKLIST"
---

# API Security Checklist

## Trigger

### When to Use

This shared skill contract owns the `api-security-checklist` procedure. `.claude/skills/api-security-checklist` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/api-security-checklist/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Writing the endpoint's reference documentation belongs to `api-doc-standards`.
The lane order, approvals and implementation of the `fullstack-website` harness
stay with that harness; this checklist only supplies its backend-api-design and
security-review lanes with the review below.

## Procedure

### Steps

- The endpoint or generated artifact under review.
- Caller privileges, the input schema and the output consumer.
- The source that produces the operation or public bytes, such as
  `next.config.ts`, [generate-static-seo-and-search.mjs](../../../scripts/content/generate-static-seo-and-search.mjs),
  `src/lib/content-loader.ts`, and isolated fixtures that use synthetic markers.

Take the endpoint or generated artifact, caller privileges, input schema and
output consumer. Trace input to the operation or public bytes. A request to
rotate credentials or deploy protection is outside this review procedure.

| Boundary       | Exercise                                                   | Blocking evidence                                                 |
| -------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Authentication | Missing/expired identity on a protected operation          | Protected data or action is available                             |
| Authorization  | Valid identity with another owner's resource               | Cross-owner access succeeds                                       |
| Validation     | Wrong type, oversized value, traversal and unexpected keys | Input reaches a sensitive sink without the required check         |
| Output         | Inspect a synthetic secret marker and draft fixture        | Private fields or draft body reach public JSON/HTML               |
| Errors         | Trigger an invalid request in an isolated fixture          | Response or logs disclose credentials or internal sensitive state |

For this repository, `next.config.ts` selects static export (`output: "export"`).
Search JSON (`search-index.{ko,en}.json`) and RSS/sitemap feeds are public static
artifacts; client-side filtering or hidden UI is not authorization. Review
`generate-static-seo-and-search.mjs`, `src/lib/content-loader.ts` (`rehype-sanitize`
protocol allowlist), and `src/lib/safe-json-ld.ts` (`<` escaping). Do not add
imaginary auth middleware to a static artifact. Mark per-user auth not applicable
only after proving that no protected operation is claimed; treat the public-data
allowlist, locale partitioning, anti-harvesting email assembly, and draft
exclusion as required.

### Failure Handling

A row whose blocking evidence is observed is a finding, not a pass; report it
with the fields listed under Outputs. When the fixture requests for a protected
operation cannot be executed, keep that boundary unverified instead of marking
it passed or not applicable. A request to rotate credentials or deploy
protection stops this review and returns to the requester.

## Outputs

### Artifacts

Return boundary, exploit precondition, observed result, severity, file location,
remedy and verification status. Redact values; use synthetic markers in tests.

The `fullstack-website` backend-api-design and security-review lanes consume
these findings.

### Handoff

Related documents:

- `.agents/skills/fullstack-website/SKILL.md` — loads this checklist in its
  backend-api-design and security-review lanes
- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

```bash
npm run validate:config-contracts
```

The content gates check the implemented public boundary of the static export;
this repository has no API server and no request-fixture suite. For a
protected operation, run both unauthenticated and wrong-owner fixture
requests; unavailable execution remains unverified.

### Limits

Completion covers each boundary row exercised or marked unverified, and the
public-data allowlist and draft exclusion checked by the content gate. The
findings go back to the `fullstack-website` lane that loaded this checklist.
