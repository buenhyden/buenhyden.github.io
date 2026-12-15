---
title: "Claude Runtime Adapter"
version: "1.3.0"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2026-11-06"
artifact_id: "GOV-PROVIDER-CLAUDE-CLAUDE"
---

# Claude Runtime Adapter

## Overview

This file binds Claude Code to the shared Stage 00 router. It owns startup
order and Claude-native paths only; shared behavior remains in
`.agents/**`.

## Startup Order

1. Load `AGENTS.md`, then `.agents/README.md`.
2. Load only the scope and policy files selected by that router.
3. Bind Claude-specific behavior through
   `.claude/provider.md`.

## Native Paths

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

## Verification

```bash
node scripts/validation/validate-agent-imports.mjs
```

## Related Documents

- [Agent Governance Hub](../.agents/README.md)
- [Claude Provider Notes](provider.md)
- [Claude agent mirrors](agents/README.md)
- [Claude hook scripts](hooks/README.md)
- [Skill Library](../.agents/skills/README.md)
