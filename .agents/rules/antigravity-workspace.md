---
description: "Workspace governance, public boundary, approval, and Node 26 ESM verification rules for Antigravity sessions in buenhyden.github.io."
trigger: always_on
---

# Antigravity Workspace Rule — buenhyden.github.io

This repository builds, renews, and delivers the standalone public static blog at
`https://buenhyden.github.io/`. Follow the shared governance chain before editing
or running commands:

1. Read [`.agents/README.md`](../README.md) and select only the policies required
   for the active task scope.
2. Read [`RTK.md`](../../RTK.md) before shell execution and never wrap `git push`,
   `gh`, `test:e2e`, or `quality:gate`.
3. Read [`.agents/governance/scopes.md`](../governance/scopes.md) and the active
   Role under `.agents/roles/` before editing or delegating.
4. Before working inside a working root listed in
   [`.agents/governance/runtime-entry.md`](../governance/runtime-entry.md), read
   that root's `AGENTS.md` (and any nearer stage `AGENTS.md`).

## Non-Negotiable Boundaries

- **Public repository boundary**: Never write drafts, unpublished posts, private
  repository names outside permitted current references, internal host IPs,
  personal addresses, or secret-like values into any tracked file. Published
  content under `content/`, `public/images/content/`, and `config/taxonomy/`
  arrives only through a publication pull request.
- **Protected branches and approvals**: Never direct-push to `main` or `dev`,
  never force-push, never run `gh pr merge --admin`, and never discard user work
  with `git reset`, `git clean`, or `git restore`. Merging into `main`,
  releasing, deploying, changing protection rules, or managing secrets requires
  explicit operator approval under
  [`docs/00.workspace/04.quality/0003-approval.md`](../../docs/00.workspace/04.quality/0003-approval.md).
- **Provider mirrors**: Edit canonical Skills only under `.agents/skills/<name>`
  and regenerate `.claude/skills/<name>` with
  `node scripts/setup/materialize-skill-provider-links.mjs --write` (zero
  symlinks). Edit canonical Roles only under `.agents/roles/` and regenerate
  native agent projections with
  `node scripts/setup/materialize-agent-provider-adapters.mjs --provider <claude|codex|antigravity>`.
- **Language boundary**: Write human-facing workspace documents under `docs/` in
  Korean by default (technical terms, commands, paths, and rule IDs may remain
  in English). Keep AI-consumed runtime surfaces (`.agents/**`, `.claude/**`,
  `.codex/**`, root/nested `AGENTS.md`, and `01.tasks/`, except human-facing
  `README.md` indexes) in English.
- **Verification and evidence**: Run the narrow checks selected by
  [`docs/00.workspace/04.quality/0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md)
  on the Node 26 ESM toolchain (`.nvmrc`), and report exact commands and real
  PASS/FAIL/NOT_RUN outcomes. Never fabricate approvals, reviews, or test runs.
- **Agent layout boundary**: Keep AI agent directories strictly limited to
  `.agents/`, `.claude/`, and `.codex/`, and agent instruction files strictly
  limited to `AGENTS.md` and `CLAUDE.md`. Never create `.agent/`, `.gemini/`,
  `.cursor/`, `.windsurf/`, `docs/02.architecture/`, `GEMINI.md`,
  `AGENTS.override.md`, `CLAUDE.local.md`, or `CODEX.md`.
- **Temporary files**: Place disposable scratch files only under the Git-ignored
  `.workspace-tmp/<session-id>/` directory and remove both run-owned files and
  `.workspace-tmp/` itself (`scripts/ops/clean-workspace-tmp.mjs`) when the task
  finishes. Keep shared memory in `.workspace-memory/` and session briefs/traces
  in `.workspace-sessions/`.
