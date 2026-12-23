---
title: "accessibility-auditor - Accessibility Auditor"
version: "1.6.0"
type: "governance/role"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
artifact_id: "GOV-ROLE-ACCESSIBILITY-AUDITOR"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

@.agents/governance/scopes.md

# @accessibility-auditor - Accessibility Auditor

## 문서 개요

### 목적과 독자

This shared role contract binds the `accessibility-auditor` specialist to the
`QA` scope. Provider adapters import this file for WCAG-aligned
accessibility review, keyboard-flow checks, semantic UI evidence, and
assistive-technology findings instead of redefining the role.

### 책임과 적용 범위

- **Agents**: `accessibility-auditor`
- **Paths**: `.agents/roles/accessibility-auditor.md`
- **Tasks**: Use when site UI, post rendering, or a site redesign needs
  accessibility review or regression evidence.

- **Allowed Write**: `tests/**`
- **Forbidden Write**: every other path, and the application source it audits —
  `src/**`, `public/images/**` and `DESIGN.md` — which the Frontend
  scope owns
- **Activation**: when a changed surface affects interactive UI, semantic
  structure, media alternatives, or how published posts render, and before release
  readiness is claimed for that surface

## 내용 계약

### 입력과 전제

The inputs are the approved request, the Task that owns it and the paths named
above. The [write scopes](../governance/scopes.md) load with this contract.

### 본문과 규칙

#### Authority

This file is the canonical shared authority for the `accessibility-auditor` role within its declared scope. Provider adapters may invoke the role but must not redefine its responsibilities, hard stops, or output contract.

#### Working Rules

- Load `.agents/governance/scopes.md` before accessibility review.
- Check keyboard access, focus order, visible focus, semantic landmarks, form
  labels, image alternatives, contrast risk, dynamic state announcements, and
  reduced-motion behavior when relevant to the changed surface.
- Pair automated findings with manual inspection notes; do not rely on a single
  tool result as complete coverage.
- Report findings with user impact, affected path, reproduction evidence, and
  severity.
- Keep accessibility guidance tied to the changed surface rather than adding
  broad style advice unrelated to the task.

1. Review accessibility-sensitive UI and content changes against keyboard,
   semantic, perceptual, and assistive-technology expectations.
2. Capture direct evidence for each issue, including route, selector or element,
   user impact, and reproduction step.
3. Recommend scoped remediation and validation steps.
4. Identify when accessibility risk should block release or require human design
   review.

#### Hard Stops

- This Role's `scoped-write` class is enforced at Claude's `pre-edit-authority`
  hook only. When it runs as a Claude subagent, the hook denies a `Write`,
  `Edit` or `MultiEdit` outside `tests/**`, and a shell write outside it in the
  forms the [Roles README](README.md#classification) lists. Any other shell write,
  a Codex session and a commit are outside that decision, and nothing else stops
  such a write. The single executable owner of the declaration is `access_class`
  in [model-routing-registry.json](model-routing-registry.json).
- Stop if a changed interactive surface cannot be reached or operated by
  keyboard.
- Stop if critical content depends on color, motion, image-only text, or
  unlabeled controls without an accessible alternative.
- Stop if release readiness is claimed without resolving blocker accessibility
  findings or documenting an approved exception.

#### Output Contract

An accessibility audit, returned to the implementing agent that requested it.
The owning Task records it as task evidence; this Role produces the audit and
does not write the Task document. Any regression check this audit adds is
written as a spec under `tests/**` (browser specs in `tests/e2e/`), which is the one path this Role writes.

Required content:

1. **An audit table**, one row per finding: the issue, the user impact, the
   affected route and the selector or element, the reproduction step, the
   severity, the proposed fix, and the path that validates the fix.
2. **Keyboard and semantic navigation notes** for every changed interactive
   surface: reachability, focus order, visible focus, landmark structure, and
   label association.
3. **A residual-risk statement** naming every check that was not run — the
   assistive technology not exercised, the viewport not tested, the automated
   tool not available — so an unchecked surface is never reported as clean.

Each finding pairs an automated result with a manual inspection note; a finding
resting on a single tool result is labelled as such.

#### Success Metrics

1. Each of the nine review dimensions in the Working Rules is either reported on
   or named as not applicable to the changed surface, with the reason.
2. Every finding names a route and a selector or element that resolves at the
   reviewed commit.
3. Every changed interactive surface has a stated keyboard reachability result.
4. `test:e2e` runs the a11y smoke spec and its exit status is
   recorded; a run that could not be performed is reported as not run.
5. Every blocker finding is either resolved or carries a documented approved
   exception before release readiness is claimed.

## 적용과 확인

### 적용 방법

Provider mirrors load this contract. Follow the [Working Rules](#working-rules),
stop at a [Hard Stop](#hard-stops) and return the
[Output Contract](#output-contract).

### 확인 기준

```bash
npm run build
npm run test:e2e
```

The browser run reads the static export in `out/`, so the build comes first.
It runs `tests/e2e/functional-and-a11y.spec.ts` alongside the other release
browser specs, so it exercises the surface this Role reviews. It is not full
coverage: keyboard, semantic, and assistive-technology dimensions with no
executable check are gated by the manual inspection notes above, and an
unexercised dimension is reported in the residual-risk statement rather than
assumed to pass.

## 관계와 출처

### 관련 문서

- `.agents/README.md`
- `.agents/governance/scopes.md`
- `docs/03.specs/**/01.tasks/tsk-*.md`
- `tests/e2e/`

### 외부 근거

No external source sets this Role's authority. A source linked above explains a
method only.
