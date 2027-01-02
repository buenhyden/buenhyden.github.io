---
title: "Project Notes: template-feedback"
version: "0.1.3"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
skill: "template-feedback"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval of the template-feedback Skill (2026-12-31)"
---

# Project Notes: template-feedback

## 문서 개요

### 목적과 독자

For sessions executing `template-feedback` in this repository. Only repository-specific details belong here.

### 책임과 적용 범위

The shared purpose, procedure, authority, and enable/disable rules live in [SKILL.md](../SKILL.md) and are not duplicated here.

## 내용 계약

### 입력과 전제

Read [SKILL.md](../SKILL.md) first. Run commands from the repository root.

### 본문과 규칙

#### When To Read This

Before collecting candidate issues, and whenever the operator asks to turn the weekly reminder on or off.

##### Commands

This repository runs on Node 26 ESM with zero Python runtime scripts, so the helper script and its test are implemented inside this Skill folder in Node.

```bash
node .agents/skills/template-feedback/scripts/template-feedback.mjs status
node .agents/skills/template-feedback/scripts/template-feedback.mjs record
node .agents/skills/template-feedback/scripts/template-feedback.mjs on <owner/name>
node .agents/skills/template-feedback/scripts/template-feedback.mjs off
```

##### Repository Context

| Subject                 | Here                                                                                                                                                                                      |
| :---------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Template relationship   | This repository shares the folder layout and document contract with its template; exact upstream edition is not pinned in-tree.                                                           |
| Shared areas to inspect | `.agents`, `.claude`, `.codex`, `.github`, `scripts`, `docs/00.workspace`, `docs/99.templates`. Runtime hooks and validators live under `scripts/lib/runtime` and `scripts/ops`.          |
| Evidence sources        | Merged pull request bodies, commit messages, and Task records under `docs/03.specs`.                                                                                                      |
| High-signal areas       | Windows portability, Node 26 ESM hook runtime behavior, TypeScript 7 + Oxlint/Oxfmt, static export build/deploy, Korean/English document boundary, and public repository boundary checks. |
| Out of scope            | Blog posts, site UI, search index, and design-system package issues (report design-system issues to that package repository instead).                                                     |
| Public visibility       | This is a public repository. Never write private template names, internal host addresses, or operator personal data into commits, PRs, or issues.                                         |
| State record            | `.workspace-memory/template-feedback.json` (Git-ignored; reads legacy `.workspace/template-feedback.json` as read-only fallback until rewritten).                                         |
| Tests                   | `npm run test:unit` runs this Skill's self-contained test `../scripts/template-feedback.test.mjs` with zero imports from root `scripts/` or `tests/`.                                     |

##### Verification Notes

- Reproduce candidate findings against the template's latest release in an ephemeral `.workspace-tmp/` folder (removed when done) and check the development branch before declaring code unused.
- Check existing template policy documents before opening an issue so already-documented rules are not re-filed.

## 적용과 확인

### 적용 방법

Follow the matching row above for each step in [SKILL.md](../SKILL.md).

### 확인 기준

```bash
npm run test:unit
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Maintenance Policy](../../../../docs/00.workspace/06.maintenance/0001-maintenance.md)

### 외부 근거

No external source applies.
