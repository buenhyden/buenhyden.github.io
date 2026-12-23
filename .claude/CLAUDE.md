---
title: "Claude Runtime Adapter"
version: "1.4.0"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-12-23"
artifact_id: "GOV-PROVIDER-CLAUDE-CLAUDE"
scope:
  subject: "workspace"
  layer: "provider"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Claude Runtime Adapter

## 문서 개요

### 목적과 독자

For Claude Code sessions in this repository: what to load at startup and where the
Claude-native files are.

### 책임과 적용 범위

This file binds Claude Code to the shared common router. It owns startup
order and Claude-native paths only; shared behavior remains in
`.agents/**`.

## 내용 계약

### 입력과 전제

The root `CLAUDE.md` imports this file.

### 본문과 규칙

#### Startup Order

1. Load `AGENTS.md`, then `.agents/README.md`.
2. Load only the scope and policy files selected by that router.
3. Bind Claude-specific behavior through
   `.claude/provider.md`.

#### Native Paths

- `<working root>/CLAUDE.md` holds exactly `@AGENTS.md`, so a Read in that root
  loads its common entry; the root list lives in
  `.agents/governance/runtime-entry.md`.
- `.claude/agents/*.md` exposes shared Role contracts as Claude mirrors.
- `.claude/skills/<name>` links to the matching canonical .agents Skill folder.
- `.claude/settings.json` binds Claude-native Hook events.
- `.claude/hooks/runtime-adapter.mjs` is the Claude-native transport to
  `scripts/ops/agent-hook-runtime.mjs`.

Agent taxonomy lives in `.claude/agents/README.md`, Skill membership lives in
`.agents/skills/README.md`, Hook taxonomy lives in
`.claude/hooks/README.md`, and provider-specific behavior lives in
`.claude/provider.md`.

## 적용과 확인

### 적용 방법

Follow the [Startup Order](#startup-order) before other work.

### 확인 기준

```bash
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

- [Agent Governance Hub](../.agents/README.md)
- [Claude Provider Notes](provider.md)
- [Claude agent mirrors](agents/README.md)
- [Claude hook scripts](hooks/README.md)
- [Skill Library](../.agents/skills/README.md)

### 외부 근거

No external source applies.
