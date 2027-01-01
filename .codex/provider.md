---
title: "Codex Provider Notes"
version: "2.23.1"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
artifact_id: "GOV-PROVIDER-CODEX"
scope:
  subject: "workspace"
  layer: "provider"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Codex Provider Notes

> Dated observations below were made before this repository's governance was
> copied from the private writing repository. They describe provider behaviour
> and are not evidence for this repository until observed here again.

## 문서 개요

### 목적과 독자

This native adapter binds Codex to the common .agents source. Read the shared
router first; this file owns only Codex differences and loading limitations.

### 책임과 적용 범위

Root AGENTS.md, .codex native files, and common Skill discovery through
.agents/skills. Do not add a Codex-only Skill copy or a redundant .codex/skills view.

## 내용 계약

### 입력과 전제

The inputs are the common router, the hook registry and the native settings of this
provider.

### 본문과 규칙

#### Authority

Workspace policy lives under [docs/00.workspace](../docs/00.workspace/README.md);
the [common router](../.agents/README.md) selects it alongside shared execution contracts. The
[entry contract](../.agents/governance/runtime-entry.md) defines root-shim
responsibilities. [.codex/README.md](README.md) owns the native surface map;
Agent and Hook detail stays in their existing READMEs.

#### Working Rules

- AGENTS.md is the provider-neutral entry Codex reads natively. It instructs
  reading the router, selected policies, RTK.md, the common Skill index and this
  binding; .agents/skills is the documented Codex native discovery root. A Markdown path or @ token does not
  automatically import another instruction file.
- Codex concatenates `AGENTS.md` files from the Git root down to the session
  working directory once, at session start; a working-root `AGENTS.md` below
  that directory is not loaded natively. Start Codex in the working root
  (`codex -C <root>`) when the work stays in one root, and read each other
  working root's file before working there. SessionStart context names that
  duty, and an allowed PreToolUse write (Write, Edit, MultiEdit or
  apply_patch) under a working root returns `hookSpecificOutput.additionalContext`
  listing the applicable `AGENTS.md` chain; Bash calls carry no folder rules.
  Codex support for that field on PreToolUse and SessionStart is evidenced by
  openai/codex main `codex-rs/hooks/src/schema.rs` and
  `hooks/schema/generated/session-start.command.output.schema.json`, checked
  2026-11-06; delivery in a live session is a separate observation. The
  [runtime entry contract](../.agents/governance/runtime-entry.md#working-root-loading)
  owns the loading rule.
- Generated agents/\*.toml must explicitly instruct reading the matching common
  Role and scope contract. Native names match filenames. Exact model and effort
  values come only from the common model-routing registry. Descriptions do not
  prove tool enforcement, account entitlement or native invocation.
- Observed 2026-09-27: Codex CLI 0.157.1 offers every project Role to
  `spawn_agent`, and a project manifest replaces a personal agent of the same
  name; 0.155.1 offered almost none. Ask a session for its `spawn_agent` roles
  before relying on a Role under an older CLI.
- A spawned Role takes its model, effort and `developer_instructions` from its
  manifest. Per the
  [provider documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents),
  it inherits the parent's sandbox and approvals, so run a read-only Role from a
  read-only parent session.
- The Codex bindings use the GPT-6 family; each class's model and effort come
  from the model-routing registry, which follows the newest released models
  rather than what one subscription offers. `gpt-6.3-astra` is limited to the
  `planning` class (design and planning Roles); keep it off every other class.
- Hooks are declared once in hooks.json. Do not add duplicate inline hooks.
  Windows uses hook-runner.mjs through commandWindows; POSIX uses hook-runner.sh.
  Both derive the physical root from their own location and validate
  CODEX_PROJECT_DIR as an assertion; it never uses that variable as root authority.
  The verified root and Codex event go to scripts/ops/agent-hook-runtime.mjs.
  Claude hook adapters must never be executed by Codex.
- `PostCompact` surfaces the recovery instruction as an operator-visible
  `systemMessage`. `SessionStart` carries model-facing context when Codex
  delivers a compact-triggered session start.
- Events, matchers and blocking capabilities are owned by the common hook
  registry. The coverage matrix is a category summary, not a second event list.
- Common quality policy owns allow semantics and proportional gates. A hook allow
  result does not bypass Codex sandboxing, approval or operator controls.
  Full document/build checks are not attached to every edit;
  `post-edit-check` reads only the edited files.
- Use the runtime and checks that Quality Policy selects. Do not read
  global credentials, personal configuration or private plugin state for a
  path migration. Codex has no project-level read deny list, so `.env` files
  are protected by the sandbox, approval prompts and the shared hook rather
  than by an entry like Claude's `Read(./.env)` deny. Shared harness and memory rules remain common owners.
- Publication pull request review and merge are owned by
  [Workspace Policy](../docs/00.workspace/01.project/0001-workspace.md) and the
  [Approval Policy](../docs/00.workspace/04.quality/0003-approval.md); this adapter restates
  neither and cannot lower either.

#### Skill Discovery and Runtime Evidence

The documented project Skill path is .agents/skills/<name>/SKILL.md. The common
index remains the sole membership list. Codex also reads a selected SKILL.md
explicitly before executing its procedure. Current status/artifact_id fields
remain repository extensions; native parsing and portable-spec conformance are
separate from the repository contract.

Observed 2026-11-14 with Codex CLI 0.167.2: a read-only `codex exec` listed the
project Skills open to implicit selection and warned "Exceeded skills context budget. All skill descriptions were
removed and 500 additional skills were not included", caused by the operator's
personal Skills. Without descriptions Codex selects a project Skill less
reliably, so name the Skill or its `SKILL.md` path when a procedure must run.
Raising `skills.max_context_tokens` to its 10,000-token maximum for one run
changed neither the warning nor the list, so the project sets no budget; reducing
the personal Skill set is the operator's choice.

This configuration is a loading design, not a native receipt. Discovery, actual
invocation, model access and Hook enforcement must be observed separately in a
fresh provider session. Rereading files in a running session is not fresh-start
loading evidence.

Project hooks require normal project and exact-definition trust. Never use a
trust bypass or global activation to manufacture an execution result. Do not add
a plugin, server or config key merely for symmetry with Claude. The project `config.toml` turns off Codex memory
generation and use in favour of the shared workspace store and sets the approval
defaults below. It applies once the project is trusted and outranks the user
config; CLI flags, profiles and managed requirements can still override it.

#### Approval and Sandbox Defaults

Reviewed 2026-10-13 against the
[approval policy](../docs/00.workspace/04.quality/0003-approval.md) with Codex CLI 0.160.0 and the
[config reference](https://learn.chatgpt.com/docs/config-file/config-reference) and
[approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security.md)
pages. The project config sets `approval_policy = "on-request"`,
`approvals_reviewer = "user"`, `sandbox_mode = "workspace-write"` and
`[sandbox_workspace_write] network_access = false`. Workspace-write keeps `.git`,
`.agents` and `.codex` read-only, so commit, merge, push, networked commands and
writes outside the workspace or to governance roots escalate to an operator
prompt; `user` keeps the reviewer agent from answering it. The operator approved
`rules/project.rules` on 2026-10-13: it forbids `rm -rf`, force push and
`git reset --hard`, mirroring the Claude deny list; `codex execpolicy check`
returns `forbidden` for those and no decision for `rm -r`, a normal push and
`git status`. Whether a forbidden rule also stops a command the workspace sandbox
would run without approval is not yet observed in a live session. The
cost-guarded `test:e2e`/`quality:gate` entrypoints carry a `prompt` rule (`codex execpolicy check`
returns `prompt` for them on 0.163.0, 2026-10-20). On 2026-10-13 `codex doctor`
(0.160.0, no model call) reported approval `OnRequest` with restricted filesystem
and network for this repository; it shows the effective values without naming
the layer, and `codex exec` always reports `approval: never`. On 2026-10-14 the
operator's interactive Codex session reported `Permissions: Workspace (Ask for
approval)` in `/status`, the workspace-write sandbox with on-request approval.
In that session both `git commit --allow-empty` and `rm -rf _workspace/x` raised
the approval prompt ("Would you like to run the following command?"). The
commit prompt is the expected escalation. For `rm -rf` the prompt shows the
command did not run unasked, but the `forbidden` decision of
`rules/project.rules` was not observed: the session prompted instead of
refusing although `rules/project.rules` was present in that checkout. Codex on
Windows runs every command as `pwsh.exe -Command '<script>'`, and a prefix rule
matches the leading words, so the rule file cannot see the wrapped command. The
shared permission hook now reads the script inside `pwsh`/`powershell -Command`
as it does for `bash -c`, refuses any forced recursive removal (including
`Remove-Item -Recurse -Force`), and fails closed on `-EncodedCommand` and
`-File`; the PermissionRequest transport returns `COMMAND_BLOCKED` for the
wrapped `rm -rf` and force push. Later on 2026-10-14 the operator's Codex
session ran `rm -rf _workspace/qa-temp` and the folder was deleted: the
workspace-write sandbox ran it without a prompt, and PermissionRequest
[does not run](https://learn.chatgpt.com/docs/hooks) for a command that needs no
approval. The Codex PreToolUse binding therefore matches `Bash` as Claude's does,
and on that path the shared runtime refuses forced recursive removal and the
credential, printed-secret, fetched-script and global Git configuration shapes
named in [approval](../docs/00.workspace/04.quality/0003-approval.md), and retains
existing fail-closed checks for opaque or unresolved shell execution, including
`-File` and `-EncodedCommand`. Since 2026-11-14 the Git rules (a push to
main or dev, a forced push, work-discarding commands, alias writes, and a forced
`gh pr merge --admin`) are judged on that
path too, because a command that needs no approval raises no prompt; the
script-mutation rules stay at the prompt. After the
Windows override below, the operator's fresh Codex session on 2026-10-14 asked
for `rm -rf _workspace/test.md` and reported "Blocked by hook: Command is
blocked by shared safety policy." from PreToolUse; the file was not deleted.

This classification is a best-effort layer, chosen by the operator on
2026-10-14. It reads command text with a POSIX lexer after translating PowerShell,
plus a fail-closed word check for cmd syntax, so it catches common and moderately
obfuscated removals but cannot be complete: a .NET call such as
`[IO.Directory]::Delete()` or a `.Delete()` method in a pipeline is not covered.
The operator's approval prompt remains the control; a finding that another
form passes is expected and is not by itself a regression.

#### Stop Hook Observation

The project binds Stop to the non-blocking `turn-capture` capability (Agent
Operation Policy, Session Capture) and `UserPromptSubmit` to `prompt-capture`. A
`hook: Stop Failed` line does not by itself implicate them: the operator's user,
system, managed or plugin hooks can bind the same event. A changed
`hooks.json` changes the hook hashes, so Codex runs the new and changed project
hooks only after the operator trusts them again in an interactive session.

#### Transport Failure and Budget

On Windows, Codex starts a hook command through `%COMSPEC%` (`cmd.exe /C`)
when it has no session shell, and through the session shell otherwise
([command_runner.rs](https://github.com/openai/codex/blob/main/codex-rs/hooks/src/engine/command_runner.rs),
checked 2026-10-14). `cmd.exe` does not expand `$(git rev-parse --show-toplevel)`,
so the POSIX `command` exits 127 there and the hook decides nothing, which is
consistent with the forced removal that ran unrefused. Each hook therefore
carries a `commandWindows` override that runs a compact shell-neutral `node -e`
bootstrap walking upward from `process.cwd()` to locate and delegate to
`.codex/hook-runner.mjs <event> <capability>` (failing closed with exit `2` for
`PreToolUse` or exit `0` + structured `deny` JSON for `PermissionRequest` if the
runner cannot be found or started). `.codex/hook-runner.mjs`
sanitizes the Git environment, derives the physical repository root from its own
location, verifies `CODEX_PROJECT_DIR` strictly as an assertion, enforces reentry and timeout bounds,
validates stdout against the closed Codex hook output contract, and emits
structured fail-closed diagnostics. The live refusal recorded above (2026-10-14)
used an earlier override that ran `hook-runner.sh` through bash, so it is not
evidence for the Node transport.

Decided 2026-11-05 on the operator's instruction (inc-2026-0002 follow-ups):

- The Node transport has not been observed with Windows PowerShell 5.1 as the
  session shell or with the WSL `bash` launcher, so treat both as unverified.
- No in-hook failure signal is added. A transport that cannot start also
  cannot run a SessionStart reporter, so such a signal would be absent exactly
  when it is needed. After a Codex upgrade or a change of shell, the operator
  confirms that a forced removal of an empty probe folder is refused at
  PreToolUse, and `node scripts/validation/validate-agent-imports.mjs` keeps
  every hook's `commandWindows` override in place.

Decided 2026-12-02 on the operator's instruction (AUD-0027 m0059): a Codex session
started in WSL on the Windows checkout (a 9p mount) stays
supported for code work, and its hooks and guards run, but it neither writes nor
shares workspace memory and session capture. Those stores refuse it with
`MEMORY_UNSUPPORTED_FILESYSTEM` and `SESSION_CROSS_OS_FILESYSTEM`, and the session
continues (observed 2026-12-02). The refusal is kept because a Windows writer
ignores a WSL SQLite lock on 9p ([environment charter](../docs/00.workspace/05.environment/0002-environment-charter.md)).
A session that needs shared memory or capture runs Codex from the Windows path.
A separate WSL clone on ext4 has its own stores, which are not
shared with this checkout.

The POSIX transport requires GNU timeout in the bash tool path. It kills the
shared child after 10 seconds, the same bound as
`ADAPTER_TRANSPORT_TIMEOUT_MS`, buffers stdout until successful exit and rejects
nested self-invocation with `CODEX_HOOK_REENTRY`. The temporary stdout
buffer preserves bytes for validation and is removed on exit. It forwards the exact
empty non-decision without a second Node process. Other output has a two-second
check for the core's canonical JSON and the event's allowed output shape.
Blocking event failures become exit 2 for PreToolUse or exit 0 with a structured
deny for PermissionRequest. Session and compaction errors remain advisory at
the provider. Failure discards partial, malformed and unsupported child stdout.

The manifest's event budgets equal the registry's `native_timeout_s` (15 seconds
for every event since 2026-10-21), above the 10-second shared-core deadline and
two-second output check. A shorter native budget can prevent a report. No local
test in this repository covers process termination or returned output; both, and
provider enforcement, need their own observation.
The [official hook contract](https://learn.chatgpt.com/docs/hooks), checked
2026-09-29, documents exit 2 for PreToolUse blocking and a structured deny for
PermissionRequest. Do not infer every event's denial from a generic nonzero exit;
record fresh native behavior separately in the Task.

Codex's session output does not name the hook that ran, so a run with many
operator-level hooks cannot attribute a result to this project. Setting
`CODEX_HOOK_TRACE_FILE` to a file path makes either transport append one line per run:
UTC time, event, capability and the exit status Codex receives, including an
early refusal before the core runs. It never records the
payload, and a failed trace write leaves the hook's result unchanged. A trace
line shows that the project transport ran, not that Codex enforced its output.
Unset, nothing is written.

Explicit model/effort overrides require the user's requested choice, reason and
current account observation in the Task. Registry defaults do not prove access.
If a response reports an unsupported model, stop and report the unavailable
binding; only an approved alternative may be selected. Do not retry through an
automatic paid API fallback. Keep subscription and API observations separate.

## 적용과 확인

### 적용 방법

Read it when changing or diagnosing the native binding, and follow the
[Working Rules](#working-rules).

### 확인 기준

Run node scripts/validation/validate-agent-imports.mjs after native changes,
then the focused tests and document checks selected by common quality policy.
Compare generated adapters with unchanged model bindings and record native
results separately in the active Task.

## 관계와 출처

### 관련 문서

- [Root AGENTS.md](../AGENTS.md)
- [Native map](README.md)
- [Agent manifests](agents/README.md)
- [Hook bridge](hooks/README.md)
- [Skills](../.agents/skills/README.md)
- [Quality](../docs/00.workspace/04.quality/0002-quality.md)
- [Official Skills](https://learn.chatgpt.com/docs/build-skills)
- [Official Hooks](https://learn.chatgpt.com/docs/hooks)

### 외부 근거

The provider documentation linked in this file describes native behavior; it grants no
authority here.
