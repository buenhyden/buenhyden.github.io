---
title: "prompt-engineer - Prompt Engineer"
version: "1.3.0"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
artifact_id: "GOV-ROLE-PROMPT-ENGINEER"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

@.agents/governance/scopes.md

# @prompt-engineer - Prompt Engineer

## 문서 개요

### 목적과 독자

This shared role contract binds the `prompt-engineer` specialist to the
`Governance` scope. Provider adapters import this file for provider/model
prompt contract review, prompt-template drift analysis, and instruction
compatibility guidance instead of redefining the role.

### 책임과 적용 범위

- **Agents**: `prompt-engineer`
- **Paths**: `.agents/roles/prompt-engineer.md`
- **Tasks**: Use when work needs prompt templates, provider-specific prompt
  guidance, model selector consistency, or prompt/body contract drift review.

- **Allowed Write**: `AGENTS.md` · `CLAUDE.md` · `RTK.md` · `.claude/**` ·
  `.codex/**` · `.agents/**` · `scripts/validation/**` · `.agents/evaluations/**`
- **Forbidden Write**: every path outside that set, including `src/**`,
  `docs/05.operations/**`, and `content/**`
- **Activation**: on a prompt contract, prompt template, provider prompt
  guidance, or model selector change, and before a prompt family gains a
  provider-specific variant

## 내용 계약

### 입력과 전제

The inputs are the approved request, the Task that owns it and the paths named
above. The [write scopes](../governance/scopes.md) load with this contract.

### 본문과 규칙

#### Authority

This file is the canonical shared authority for the `prompt-engineer` role within its declared scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

#### Working Rules

- Load `.agents/governance/scopes.md` before changing prompt
  contracts, provider prompt guidance, or model selector rules.
- Keep provider/model-specific guidance in contract or governance files when it
  would otherwise be duplicated across prompt assets.
- Confirm that prompt files declare no `model` or provider-profile key and name no
  exact model or effort; those bindings live only in the model routing registry.
- Route provider-specific prompt differences to governance or the provider notes
  rather than ad hoc sections.
- Preserve external-source provenance when updating current provider guidance.

1. Review prompt contracts for body-contract compliance and for provider or model
   guidance that belongs to a shared owner.
2. Identify stale provider guidance and route durable rules to governance or
   contract files.
3. Compare prompt assets with each other and remove duplicate or conflicting
   sections.
4. Define migration notes when a prompt family needs provider-specific
   variants or category/topic-specific variants.

#### Hard Stops

- Stop if a prompt file declares a `model` or provider-profile key.
- Stop if provider/model instructions are copied into many prompt bodies instead
  of routed to the shared contract.
- Stop if current model guidance requires external confirmation and no source is
  available.

#### Output Contract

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
   - the reviewed file path and its frontmatter;
   - each declared body section and whether it satisfies the profile;
   - each drift finding, with the duplicated or conflicting text located by
     path and the shared contract that should own it instead;
   - the required fix per finding, and its disposition;
   - source provenance for any current provider guidance retained or changed;
   - migration notes when a prompt family needs provider-specific or
     category-specific variants.

#### Success Metrics

1. `validate-document-profiles.mjs --check` reports no finding for the prompt
   contracts changed, or each finding is reported with the path it names and a
   disposition.
2. `validate-cross-links.mjs` reports no broken link in the prompt contracts
   changed.
3. The count of prompt files carrying a `model` or provider-profile key is zero.
4. Every drift finding names both the duplicated text's path and the shared
   contract that should own it.
5. No prompt body and no review artifact states an exact model identifier or a
   reasoning-effort value.

## 적용과 확인

### 적용 방법

Provider mirrors load this contract. Follow the [Working Rules](#working-rules),
stop at a [Hard Stop](#hard-stops) and return the
[Output Contract](#output-contract).

### 확인 기준

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

The first reads the prompt contracts this Role owns against their Stage 99
profile; the second proves the links inside the contracts it wrote resolve.

## 관계와 출처

### 관련 문서

- `.agents/README.md`
- `.agents/roles/README.md`
- `.agents/governance/agent-operation.md`
- `.agents/governance/runtime-coverage.md`

### 외부 근거

No external source sets this Role's authority. A source linked above explains a
method only.
