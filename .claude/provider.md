---
title: "Claude Provider Notes"
version: "1.21.1"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROVIDER-CLAUDE"
scope:
  subject: "workspace"
  layer: "provider"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Claude Provider Notes

This file contains Claude Code-specific guidance only. The shared router is
[.agents/README.md](../.agents/README.md).

## 문서 개요

### 목적과 독자

The UserPromptSubmit adapter carries shared request-intake context.
The [hook transport](hooks/README.md) preserves native turn identifiers when
present; the common owner supplies a fresh invocation identity otherwise.
Local adapter checks do not show native delivery, trust or user-visible
briefing. No native turn field is invented for an installation that does not
supply one.

This file defines Claude Code adapter behavior only. Workspace policies remain
under `docs/00.workspace/`; common agent execution contracts remain under `.agents/`.

### 책임과 적용 범위

This adapter applies to root `CLAUDE.md`, `.claude/**`, and this provider note; it grants no authority to duplicate shared policy in those runtime surfaces.

## 내용 계약

### 입력과 전제

The inputs are the common router, the hook registry and the native settings of this
provider.

### 본문과 규칙

#### Authority

This file owns Claude-specific binding guidance. The
[documentation policy](../docs/00.workspace/03.process/0003-documentation.md) owns
shared document placement; native adapters cannot override its owners.

#### Skill Mirror Sync

Project Skills under `.claude/skills/<name>` are deterministic, regular-file
rendered mirrors of the canonical `.agents/skills/<name>` packages (with zero
symlinks) so Windows, macOS, and Linux checkouts stay identical without requiring
OS symlink privileges. Never author or hand-edit files inside `.claude/skills/`.
Always edit canonical Skill packages under `.agents/skills/<name>` and run the
[setup command](../scripts/setup/materialize-skill-provider-links.mjs) with
`--write` to refresh mirrors and `--check` (also enforced by
`validate-agent-imports.mjs`) to verify byte-for-byte parity.

Static mirror parity does not prove native discovery, invocation or Hook
enforcement. Fresh provider observations and required trust remain separate.

#### Loading Rule

- Claude reads `CLAUDE.md` directly, so keep root `CLAUDE.md` as the provider entry shim.
- Put the canonical Claude runtime baseline in `.claude/CLAUDE.md`.
- Import `@AGENTS.md` first, then `@.agents/README.md`, to avoid duplicate policy text.
- Root CLAUDE.md imports .claude/CLAUDE.md before this provider note; all root imports resolve from that root file.
- Load `.agents/README.md` before scope-specific work.

#### Working Rules

- Read-only Role projections allow only `Read`, `Glob` and `Grep`. A write-tool
  denylist alone leaves Bash and inherited MCP tools available. The tool
  allowlist excludes those paths and delegation; it is not a process sandbox.
  Hooks, provider communication and managed permissions remain separate.
  Native Windows has no Claude shell sandbox; any claim covering hooks or the
  whole process needs an observed outer boundary. The selected execution belongs
  to the [environment owner](../docs/00.workspace/05.environment/0002-environment-charter.md).
  See the [subagent tool rules](https://code.claude.com/docs/en/sub-agents)
  and [sandbox scope](https://code.claude.com/docs/en/sandboxing); native success
  is recorded in the owning Task.
- Keep root `CLAUDE.md` within the thin-shim structure owned by
  [`runtime-entry.md`](../.agents/governance/runtime-entry.md); route shared details to
  `.agents/**` and Claude runtime wiring to `.claude/**`.
- Keep `.claude/CLAUDE.md` as the durable Claude runtime SSOT for this repository.
- Keep `.claude/settings.json` bound only to the capability set in
  [`hook-capability-registry.json`](../.agents/governance/hook-capability-registry.json). That
  registry owns the events, matchers, native timeouts and blocking authority
  **of the project layer**; do not restate the binding set in prose. It does not own the effective
  session: an operator's own Claude configuration can bind further hooks on the
  same events, those run alongside these, and any of them can deny. A request
  this project layer allows may therefore still be denied, and a capability
  appearing here is not evidence that it was the deciding one. Diagnose an
  unexpected denial by asking the operator what their configuration binds; do not
  read, copy or report the contents of their personal configuration.
- Use `.claude/hooks/runtime-adapter.mjs` as the Claude-native stdin/stdout
  transport into the provider-neutral runtime core. It owns no shared policy,
  uses a bounded timeout and sanitized child environment, and emits only
  documented Claude response fields.
  The registered command passes the native event and capability as arguments.
  The adapter matches the payload event and the Registry binding, and uses the
  registered event to return a structured deny if a blocking invocation fails
  before that comparison. In a fresh trusted session, observe hook delivery
  again after changing a registered command.
- Use `.claude/hooks/README.md` as the Claude transport boundary. Keep shared
  capability and binding authority in
  [`hook-capability-registry.json`](../.agents/governance/hook-capability-registry.json).
- Use `.claude/README.md` as the thin Claude adapter surface map. Workspace
  policies stay under `docs/00.workspace/` and common execution contracts under
  `.agents/`; Claude keeps no local rules subsystem.
- Treat [`hook-capability-registry.json`](../.agents/governance/hook-capability-registry.json) as the
  capability and binding authority. The runtime matrix is a stable coverage
  summary and does not own event membership.
- A Hook `allow` result is owned by
  [Quality Policy](../docs/00.workspace/04.quality/0002-quality.md); Claude permission prompts,
  sandboxing, and operator approval always still apply.
- The `permissions` block in `.claude/settings.json` is a different mechanism
  from that Hook result. [Quality Policy](../docs/00.workspace/04.quality/0002-quality.md)
  owns local verification selection and budget preflight;
  [Approval Policy](../docs/00.workspace/04.quality/0003-approval.md) owns action authority.
  `Bash(rm -rf:*)` remains a safety `deny`. Heavy `test:e2e` and `quality:gate`
  entries use native `ask`, so an operator can approve the selected bounded run
  without changing a permanent deny. Record existing budget authorization and
  the actual native decision in the Task. An ask rule may still prompt on each
  call even with an allow rule; prose approval does not suppress native prompts.
  Managed/operator denies and sandbox restrictions remain effective. A headless
  session unable to answer the prompt records BLOCKED rather than bypassing it.
- The `allow` list covers `git add`, `git commit`, `git push`, `git tag`, the
  pull-request flow (`gh pr create`, `view`, `checks`, `list`, `review` and
  `merge`), `gh release`, `gh workflow`, focused
  `node --test .github/scripts/` runs and the named local validators and formatters.
  The operator added these Git and GitHub actions on 2026-11-14 so they run
  without a native prompt ([Git Policy](../docs/00.workspace/03.process/0004-git.md#remote-boundary)); an allow rule removes only the prompt, and
  the owner's approval under the Approval Policy still applies. Read-only Git
  runs without a rule; an explicit `git diff`/`log`/`show` rule would also allow
  `--output` writes. Deletion and the cost-guarded entrypoints stay outside it.
  `deny` blocks force push, hard reset and credential files (`.env`, `secrets/**`,
  `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*credentials*`, `~/.ssh`,
  `~/.aws`, `~/.config/gh`); `ask` keeps secrets prompting in every mode, and no
  `ask` rule names an allowed command, because `ask` outranks `allow`. The shared hook still judges every `Bash` and `PowerShell` call: a push to `main` or `dev`,
  a forced push, work-discarding Git commands and a forced merge
  (`gh pr merge --admin`) are refused. Bypass mode is
  disabled. Bash and PowerShell rules match command text, not the program, so
  they are not a security boundary on their own. The Git `deny` and the cost
  `ask` rules are repeated for `PowerShell`, which matches no `Bash` rule; no
  `allow` rule is, so PowerShell calls keep their native prompt.
- A `Bash` matcher also runs for the commands of the `Monitor` tool (Claude Code
  2.1.314 or later), so the bindings do not name `Monitor`. Naming it would send
  WebSocket watches, which carry no command, to a hook that refuses them. Older
  versions run Monitor commands without this hook.
- PowerShell text is translated for the shared lexer before it is judged, and text
  that cannot be read that way is refused. A write cmdlet names no resolved
  target, so a `scoped-write` Role is refused it and uses Edit or Write instead.
- A cost entry names `test:e2e` and every package entrypoint that composes it,
  not only the innermost one. The suite's parts (`prebuild`, `build`,
  `verify:export`, `test:contracts`, `test:unit`) stay focused checks that Quality
  Policy selects one at a time; they carry no cost entry. `quality:gate` is contract-bound to compose
  `test:e2e`, so guarding only `test:e2e` leaves the composing call able to
  start the same build without the cost prompt. Calling a composing entrypoint
  to avoid the guarded command is forbidden. An entry matches by command prefix, so each entrypoint requests approval as
  `npm run <name>` from the repository root; a new composing command adds its own
  entry in the same change.
- Keep the proportional quality boundaries owned by
  [Quality Policy](../docs/00.workspace/04.quality/0002-quality.md). Do not bind full document or build
  suites to every edit; `post-edit-check` reads only the edited file.
- Treat the [Harness Policy](../.agents/governance/harness.md) as the shared harness
  contract; Claude files only bind it to native runtime surfaces.
- Route memory lifecycle to
  [Agent Operation Policy](../.agents/governance/agent-operation.md) and neutral policy,
  loop, trace, and redaction behavior to the shared agent hook runtime. Do not
  duplicate either contract in `.claude/**`.
- Use `.claude/**` only for Claude runtime assets; route shared policy to its
  workspace or common execution owner through [.agents/README.md](../.agents/README.md).
- Use `.claude/agents/README.md` as the Claude agent mirror taxonomy. Claude
  agent files are thin runtime mirrors: frontmatter plus a canonical shared
  agent import and the matching shared scope import.
- Claude mirrors bind model aliases (`fable`, `opus`, `sonnet`, `haiku`), which
  resolve to the current release of each family. `fable` is limited to the
  `planning` class. A project mirror loads over a same-named personal agent, and
  a per-call `model` override from the delegating session replaces the mirror's
  model.
- Do not copy role instructions into `.claude/agents/*.md`; update the
  canonical shared contract under `.agents/roles/*.md`
  instead.
- Use rendered per-Skill mirrors under `.claude/skills`. Each directory is
  generated byte-for-byte from `.agents/skills/<name>` by
  `scripts/setup/materialize-skill-provider-links.mjs --write` with zero
  symlinks; the canonical membership index stays in `.agents/skills/README.md`.
  Do not add a provider-local membership README or hand-edit mirrored Skill bodies.
- Each working root listed in
  [`runtime-entry.md`](../.agents/governance/runtime-entry.md#working-root-loading)
  holds a `CLAUDE.md` containing exactly `@AGENTS.md`. Claude loads it lazily on a
  Read in that subtree; a Write to a new file or a Bash edit without a prior Read
  does not. The pre-edit hook returns `hookSpecificOutput.additionalContext`
  naming the applicable `AGENTS.md` chain for an allowed Write, Edit or MultiEdit
  under a working root, and the adapter forwards that context as an allow; Bash
  calls carry no folder rules. SessionStart context states the reading duty and,
  after `compact` or `resume`, asks for the router and the active Task. Add no other nested `CLAUDE.md` and no
  policy to a shim.
- Do not create `CLAUDE.local.md`; repository policy restricts agent instruction files to `AGENTS.md` and `CLAUDE.md` only. Use `.claude/settings.local.json` for ignored personal Claude settings.
- Do not edit or document `.claude/settings.local.json`; it is an ignored local
  override.

- Run heavy test groups separately from other shell calls: under load the hook
  adapter denies a call after 10 seconds, inside its 15-second native limit.
- Read-only subagents add that load too: every file they read runs hooks. Keep
  shell calls few and serial until they finish.
- For bulk edits, use Edit or `sed` with explicit file names; the shared hook
  can refuse an inline multi-file script.
- Put temporary files in the ignored `.workspace/`; the hook refuses a Write
  outside the repository. Change directory only in a subshell, `(cd dir && …)`,
  because a plain `cd` moves the session's working directory.
- `next dev` can append an upgrade block to root `AGENTS.md`; check `git status` and
  remove it before committing.
- Push with plain `git push origin <branch>`; piped, refspec or `time`-wrapped Git
  commands are refused.
- Prefer JIT reads from `.agents/**` over broad context loading.
- Keep provider-specific statements out of `README.md`.
- Edit skill bodies under `.agents/skills/<skill-name>/SKILL.md`; `.claude/skills` contains rendered regular-file mirrors generated from that source.
- Edit role behavior under `.agents/roles/<agent-name>.md`;
  `.claude/agents/` is only Claude's runtime mirror surface.
- Publication pull request review and merge are owned by
  [Workspace Policy](../docs/00.workspace/01.project/0001-workspace.md) and the
  [Approval Policy](../docs/00.workspace/04.quality/0003-approval.md); this adapter restates
  neither and cannot lower either.
- Use repo-relative links only.

#### Native Failure Observation

The [official hook contract](https://code.claude.com/docs/en/hooks)
distinguishes event outcomes: PreToolUse supports exit-2 blocking,
while PermissionRequest uses a structured deny decision. By default a hook that
cannot start or reaches its native timeout lets the action proceed. The adapter
returns documented deny JSON for blocking child failures before its native
deadline. `onFailure: "block"` (Claude Code 2.1.295 or later) makes a failed hook
act as the event's block (a deny on PermissionRequest); the two blocking bindings
set it, and `validate-agent-imports.mjs` requires it there and nowhere else.
Repository fixtures do not certify project trust or delivery.

An explicitly requested model/effort override records its reason and available
account evidence. Unsupported-model responses stop the requested lane pending
an approved alternative; no automatic paid fallback or guessed entitlement.

## 적용과 확인

### 적용 방법

Read it when changing or diagnosing the native binding, and follow the
[Working Rules](#working-rules).

### 확인 기준

After changing Claude entry, Agent, Skill, or Hook wiring, run `node scripts/validation/validate-agent-imports.mjs`, `node scripts/validation/validate-document-profiles.mjs --check`, and the runtime or workspace audit named by the changed surface.

## 관계와 출처

### 관련 문서

- [.claude README](README.md)
- [.claude agent mirrors](agents/README.md)
- [.claude hook scripts](hooks/README.md)
- [Skill Library](../.agents/skills/README.md)
- Claude Code memory and CLAUDE.md guidance: <https://code.claude.com/docs/en/memory>

### 외부 근거

The provider documentation linked in this file describes native behavior; it grants no
authority here.
