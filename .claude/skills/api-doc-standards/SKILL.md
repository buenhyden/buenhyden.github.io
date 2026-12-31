---
name: "api-doc-standards"
description: "Standards for documenting request and response contracts, auth, errors, and examples in technical docs. Use when writing or reviewing API reference or endpoint documentation."
metadata:
  title: "API Documentation Standards"
  version: "1.6.8"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-API-DOC-STANDARDS"
---

# API Documentation Standards

## Trigger

### When to Use

This shared skill contract owns the `api-doc-standards` procedure. `.claude/skills/api-doc-standards` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/api-doc-standards/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not use this procedure to design an API or to fill a documentation outline
for an endpoint or artifact that is not implemented. Security review of an
endpoint's authentication, authorization or input handling belongs to
`api-security-checklist`. Inside the `technical-writer` pipeline, doc-writer
loads this skill together with `code-example-patterns`; the pipeline's phase
order and approvals stay with `technical-writer`.

## Procedure

### Steps

- The endpoint or artifact named in the request.
- Its implemented producer, consumer and delivery boundary in source.
- The existing tests and local fixture or server that can execute the request;
  the procedure requests no live service.

Start with the implemented producer, consumer and delivery boundary. Ask for the
endpoint or artifact when absent; do not invent an API to fill a documentation
outline. Record request method/path, authentication, request fields, response
fields, errors and a reproducible check. Distinguish guaranteed behavior from
an illustrative payload or an unobserved deployment response.

Worked contract: partitioned static search indexes:

[generate-static-seo-and-search.mjs](../../../scripts/content/generate-static-seo-and-search.mjs)
builds `public/search-index.ko.json` and `public/search-index.en.json`;
`src/lib/client-search.ts` queries the active locale file. In production these are
static public artifacts, not authenticated server routes.

- Request: `GET /search-index.ko.json` or `GET /search-index.en.json`, no request body or authentication header.
- Response shape: JSON object with `version`, `locale`, `documentCount` and a `documents` array.
  `buildStaticSearchIndex` in `src/lib/content-loader.ts` produces it and `src/lib/client-search.ts` types it.
  Read the producer for exact fields; do not infer a schema from one item.
- Missing artifact, non-success HTTP response or malformed JSON is a delivery
  failure. Do not promise a JSON error envelope or status code that the static
  host has not been observed to return.
- Production selection must exclude any post marked `draft: true` before
  serialization and guarantee zero cross-locale document leakage. Public artifact
  access cannot provide per-user authorization.

### Failure Handling

When the endpoint or artifact is absent, stop and ask the requester for it
instead of writing a contract. When a documented required field or failure has
no matching source or test, keep it marked unverified rather than stating it as
guaranteed behavior. When no local fixture or server can execute the request,
report the fixture results alone and leave the HTTP observation open for the
requester.

## Outputs

### Artifacts

- The documented contract: request method/path, authentication, request fields,
  response fields, errors and a reproducible check, with guaranteed behavior
  kept apart from illustrative payloads.
- A verification report that lists fixture results separately from HTTP
  observations and names the coverage that remains unverified. The requester or
  the calling `technical-writer` pipeline consumes it.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Run the search fixtures without requesting a live service:

```bash
npm test -- tests/unit/content-loader.unit.test.ts
```

These fixtures do not prove the complete index response shape or HTTP delivery.
For an actual endpoint, use its existing local fixture/server to execute the
request and capture status, content type and a redacted payload. Report fixture
results separately from HTTP observations. Compare every documented required
field and failure with source and tests; missing coverage remains unverified.

### Limits

Completion covers a contract whose documented fields and failures were compared
with source and tests, and whose fixture results and HTTP observations are
reported separately. Unverified coverage stays listed for the requester; in the
`technical-writer` pipeline the draft continues to that pipeline's later
phases, including its technical review.
