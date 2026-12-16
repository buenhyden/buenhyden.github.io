---
name: "api-doc-standards"
description: "Standards for documenting request and response contracts, auth, errors, and examples in technical docs. Use when writing or reviewing API reference or endpoint documentation."
metadata:
  title: "API Documentation Standards"
  version: "1.6.0"
  type: "governance/skill"
  status: "active"
  owner: "agent-evaluation-analyst"
  updated: "2026-12-15"
  artifact_id: "GOV-SKILL-API-DOC-STANDARDS"
---

# API Documentation Standards

## Trigger

### When to Use

This shared skill contract owns the `api-doc-standards` procedure. `.claude/skills/api-doc-standards` is a symlink to this folder, so this file is the only body and no provider copy exists.

- **Agents**: Agents routed through Stage 00 skills.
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

Worked contract: public search index:

[generate-search-index.mjs](../../../scripts/build/generate-search-index.mjs) builds `search-index.json`;
`src/lib/search/search-engine.ts` consumes it. In production this is a
static public artifact, not an authenticated server route.

- Request: `GET /search-index.json`, no request body or authentication header.
- Response shape: an array; each record includes `title`, `description`,
  `content`, `url`, `urlPath`, `section`, `lang`, classification fields and tags.
  Read the producer for optional fields; do not infer a schema from one item.
- Example projection: `{ "title": "Example", "url": "/example/" }` illustrates
  two fields only, not a complete observed record.
- Missing artifact, non-success HTTP response or malformed JSON is a delivery
  failure. Do not promise a JSON error envelope or status code that the static
  host has not been observed to return. A missing route map blocks generation.
- Production selection must exclude any post marked `draft` before
  serialization. Public artifact access cannot provide per-user authorization.

Second contract: the `blog-api` Worker. `api/src/index.ts` serves
`GET`/`POST /api/views`, `GET`/`POST /api/likes` and `POST /api/contact`;
`api/README.md` lists the interfaces and `api/test/index.test.ts` holds the
regressions. Document each route's query or JSON body fields, the Turnstile
token requirement on `/api/contact`, rate limiting, and the error statuses the
Worker returns, and state that the site keeps working when the API is absent.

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

Run the search and Worker fixtures without requesting a live service:

```bash
npm test -- tests/unit/lib/search/search-engine.unit.test.ts
(cd api && npm test)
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
