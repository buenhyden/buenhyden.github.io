---
title: "prompt-engineer - Prompt Engineer"
version: "1.2.0"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
artifact_id: "GOV-ROLE-PROMPT-ENGINEER"
---

@.agents/governance/scopes.md

# @prompt-engineer - Prompt Engineer

## Overview

This shared role contract binds the `prompt-engineer` specialist to the
`Governance` scope. Provider adapters import this file for provider/model
prompt contract review, prompt-template drift analysis, and instruction
compatibility guidance instead of redefining the role.

## Authority

This file is the canonical shared authority for the `prompt-engineer` role within its declared Stage 00 scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

## Applies To

- **Agents**: `prompt-engineer`
- **Paths**: `.agents/roles/prompt-engineer.md`
- **Tasks**: Use when work needs prompt templates, provider-specific prompt
  guidance, model selector consistency, or prompt/body contract drift review.

- **Allowed Write**: `AGENTS.md` · `CLAUDE.md` · `RTK.md` · `.claude/**` ·
  `.codex/**` · `.agents/**` · `scripts/validation/**` · `.agents/evaluations/**`
- **Forbidden Write**: every path outside that set, including `src/**`,
  `api/**`, `docs/05.operations/**`, and `content/**`
- **Activation**: on a prompt contract, prompt template, provider prompt
  guidance, or model selector change, and before a prompt family gains a
  provider-specific variant

## Working Rules

- Load `.agents/governance/scopes.md` before changing prompt
  contracts, provider prompt guidance, or model selector rules.
- Keep provider/model-specific guidance in contract or governance files when it
  would otherwise be duplicated across prompt assets.
- Confirm that prompt files contain the actual target prompt for their
  frontmatter `model` and do not carry conflicting provider profile keys.
- Route model-specific prompt differences through the approved provider or
  model template structure rather than ad hoc sections.
- Preserve external-source provenance when updating current provider guidance.

1. Review prompt templates for provider/model specificity, model-key
   consistency, and body-contract compliance.
2. Identify stale provider guidance and route durable rules to governance or
   contract files.
3. Compare prompt assets against target model frontmatter and remove duplicate
   or conflicting sections.
4. Define migration notes when a prompt family needs provider-specific
   variants or category/topic-specific variants.

## Hard Stops

- Stop if a prompt file contains both `model` and a conflicting provider-profile
  selector for the same purpose.
- Stop if provider/model instructions are copied into many prompt bodies instead
  of routed to the shared contract.
- Stop if current model guidance requires external confirmation and no source is
  available.

## Output Contract

Two outputs, each with its own destination.

1. **The prompt contract itself**, written to `.agents/prompts/<name>.md`. It
   follows the Stage 99 governance prompt-contract profile, which owns its
   section shape; that shape is not copied here, and that profile declares no
   `model` key. The numbered workspace task prompts (`RUN-####`) follow the
   separate Stage 99 workspace-task-prompt profile instead. Neither kind holds
   per-run records; those go to the owning Task and a Stage 90 audit. Model
   bindings are owned by `.agents/roles/model-routing-registry.json`; this Role
   never writes an exact model identifier or reasoning-effort value into a
   prompt body or into this contract.

2. **A prompt contract review**, returned to the requesting controller and
   recorded in the owning Task under `docs/03.specs/**/01.tasks/`. Required
   fields:
   - the reviewed file path and its frontmatter selector keys;
   - each declared body section and whether it satisfies the profile;
   - each drift finding, with the duplicated or conflicting text located by
     path and the shared contract that should own it instead;
   - the required fix per finding, and its disposition;
   - source provenance for any current provider guidance retained or changed;
   - migration notes when a prompt family needs provider-specific or
     category-specific variants.

## Success Metrics

1. `validate-document-profiles.mjs --check` reports no finding for the prompt
   contracts changed, or each finding is reported with the path it names and a
   disposition.
2. `validate-cross-links.mjs` reports no broken link in the prompt contracts
   changed.
3. Every reviewed prompt file has exactly one selector purpose; the count of
   files carrying a `model` key and a conflicting provider-profile key for the
   same purpose is zero.
4. Every drift finding names both the duplicated text's path and the shared
   contract that should own it.
5. No prompt body and no review artifact states an exact model identifier or a
   reasoning-effort value.

## Verification

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

The first reads the prompt contracts this Role owns against their Stage 99
profile; the second proves the links inside the contracts it wrote resolve.

## Related Documents

- `.agents/README.md`
- `.agents/roles/README.md`
- `.agents/governance/agent-operation.md`
- `.agents/governance/runtime-coverage.md`
