---
name: "api-security-checklist"
description: "Security checklist for API design and implementation in the `fullstack-website` harness. Use when designing or reviewing an API endpoint, its authentication or its input handling."
metadata:
  title: "API Security Checklist"
  version: "1.6.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-API-SECURITY-CHECKLIST"
---

# API Security Checklist

## Trigger

### When to Use

This shared skill contract owns the `api-security-checklist` procedure. `.claude/skills/api-security-checklist` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills.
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
  `next.config.ts`, [generate-search-index.mjs](../../../scripts/build/generate-search-index.mjs) and the
  `blog-api` Worker in `api/src/index.ts` for this repository, and isolated
  fixtures that use synthetic markers.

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

For this repository, `next.config.ts` selects static export outside
the development server and Playwright mode. Search JSON is public; client-side filtering or hidden UI is
not authorization. Review `generate-search-index.mjs` and its production content
selection. Do not add imaginary auth middleware to a static artifact. Mark
per-user auth not applicable only after proving that no protected operation is
claimed; treat the public-data allowlist and draft exclusion as required.

The `blog-api` Worker is the one live API. It has no user identity, so the
Authentication and Authorization rows apply as abuse controls: Turnstile
verification on `POST /api/contact`, per-visitor daily counting on views and
likes, and rate limiting. Exercise the Validation row on `slug` and the contact
JSON fields (length, type, unexpected keys), confirm D1 queries are bound
parameters, check CORS against the site origin, and confirm error responses do
not echo stored contact data or secrets.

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
npm run validate:content-contracts
npm run validate:draft-guard
(cd api && npm test)
```

The content gates check the implemented public boundary of the static export;
the Worker tests run its request fixtures without a live service. For a
protected operation, run both unauthenticated and wrong-owner fixture
requests; unavailable execution remains unverified.

### Limits

Completion covers each boundary row exercised or marked unverified, and the
public-data allowlist and draft exclusion checked by the content gate. The
findings go back to the `fullstack-website` lane that loaded this checklist.
