---
title: "Runtime Entry Shim Contract"
version: "2.11.0"
type: "governance/provider"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-01"
artifact_id: "GOV-PROVIDER-AGENTS-MD"
scope:
  subject: "workspace"
  layer: "provider"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Runtime Entry Shim Contract

## 문서 개요

### 목적과 독자

AGENTS.md is the provider-neutral common entry: it routes to the common
router, states the core scope, evidence and approval rules, and names each
provider binding. CLAUDE.md is the Claude shim that imports it. Neither entry
duplicates policy bodies.

### 책임과 적용 범위

It covers the root and folder entry files and their loading order. The bodies of the
rules they load stay with their owners.

## 내용 계약

### 입력과 전제

The inputs are the entry files and the working roots listed below.

### 본문과 규칙

#### Supported Shims

| Runtime     | Root entry                         | Adapter                                                                                           |
| :---------- | :--------------------------------- | :------------------------------------------------------------------------------------------------ |
| Codex       | `AGENTS.md` (native)               | `.codex/**` and [Codex provider notes](../../.codex/provider.md)                                  |
| Claude      | `CLAUDE.md`, importing `AGENTS.md` | `.claude/**` and [Claude provider notes](../../.claude/provider.md)                               |
| Antigravity | `.agents/` native discovery        | `.agents/hooks.json`, `.agents/agents/` (generated), and `.agents/rules/antigravity-workspace.md` |

#### Common Authority and Generated Projections

The real .agents directory owns common source. Besides it, the only provider
surfaces under .agents are Antigravity's native members: generated `.agents/agents`
and `.agents/hooks.json`, plus `.agents/rules/antigravity-workspace.md` for
Antigravity native rule discovery; no other adapter copy lives there, and native
execution stays in each provider root and the shared script core. Only
`.agents/skills` has a documented native Codex discovery meaning.

#### Loading Contract

Claude uses its native `@` imports, starting with `AGENTS.md`. `AGENTS.md`
itself uses no `@` syntax: it instructs any runtime to read the router, the
canonical Skill index and its own provider binding, then the selected
`SKILL.md`. Provider syntax and native discovery claims stay in the provider roots. A path mention is not automatic import or native discovery
evidence. The exact Codex support boundary is owned by [Codex provider notes](../../.codex/provider.md).

#### Folder Entries

`README.md` is written for people and `AGENTS.md` for AI agents. They never copy
each other.

| File        | Where                                                       | Contains                                                                                                                                                        |
| :---------- | :---------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `README.md` | Every governed folder                                       | What the folder holds, its structure and how a person works in it. No instructions addressed to agents.                                                         |
| `AGENTS.md` | The repository root and each working root listed below only | The root's purpose and function for an agent, its owning Roles, Skills and policies in `.agents`, the matching `.claude` and `.codex` bindings, and its checks. |

Working roots with an `AGENTS.md`: `src/` (the site's code), `scripts/`, `tests/` and
`docs/`, and the documentation stages `docs/01.requirements/`,
`docs/03.specs/`, `docs/05.operations/`,
`docs/90.references/` and `docs/99.templates/`.

`content/` has no `AGENTS.md`: the site build reads every Markdown file under it
as a published post, so its Roles are named in [Scopes](scopes.md). The site's
other top-level folders (`config/`, `public/`) follow the
repository root `AGENTS.md`.

Each has a distinct write scope, owning Roles or Skills, or checks. Every other
folder, including other subfolders of these roots and the common and provider
roots, keeps `README.md` only; its agent guidance comes from the nearest
`AGENTS.md` above it. Add a new `AGENTS.md` only for a new working root with its
own scope, Roles or checks, and list it here in the same change.

An `AGENTS.md` uses relative Markdown links `[label](path)`, never wikilinks or
`@` imports. It links to its sources rather than restating
them: the common router, the Role contracts in `.agents/roles/`, the Skills in
`.agents/skills/`, the execution contracts in `.agents/governance/`, the Claude mirrors in
`.claude/agents/` and `.claude/skills/`, and the Codex projections in
`.codex/agents/`.

#### Working-Root Loading

Each listed working root also holds a `CLAUDE.md` whose whole content is
`@AGENTS.md` and a newline. It is the only `CLAUDE.md` allowed outside the
repository root, and it carries no policy. The provider binding
`.claude/CLAUDE.md`, imported by the root file, is not a folder entry.

| Runtime | How a working-root `AGENTS.md` reaches the session                                                                                                                                                                                                                                                                                                                                                    |
| :------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude  | Loads a nested `CLAUDE.md` lazily when it reads a file in that subtree, and the shim imports the sibling `AGENTS.md`. A Write to a new file or a Bash edit without a prior Read does not trigger that load.                                                                                                                                                                                           |
| Codex   | Concatenates `AGENTS.md` files from the Git root down to the session working directory, once, at session start. A file in a root below that directory is not loaded natively. Start Codex in the working root (`codex -C <root>`) when the work stays in one root.                                                                                                                                    |
| Both    | The session-context hook tells the agent to read the `AGENTS.md` of each working root it works in, and the pre-edit authority hook returns, on an allowed Write, Edit, MultiEdit or apply_patch under a working root, additional context naming the applicable `AGENTS.md` chain. That context covers the Claude cases without a prior Read and every Codex root below the session working directory. |

Hook context is an instruction to read, not evidence that a file was read; a
Bash edit receives no path-specific context. Root step 6 in `AGENTS.md` states
the same reading duty for every runtime.

Known limits: a WSL session whose workspace root is a POSIX path while paths
arrive in Windows form gets a plain allow without folder rules; the folder list
follows the logical path, so a directory link inside the root names the logical
folder's entry. The validator inventories tracked and untracked files that Git
does not ignore, reports a linked or non-regular entry file and any `@` import in
a working-root `AGENTS.md` outside code; a Git-ignored `CLAUDE.md` is not
inventoried. Every `AGENTS.md` and `CLAUDE.md` is Governance-primary in the scope
map.

## 적용과 확인

### 적용 방법

Use it when adding a working root or changing an entry file.

### 확인 기준

The provider validators require both native shims to route to
`.agents/README.md` and require the real common root and reject any member outside its closed set.
`validate-agent-imports.mjs` also requires the set of nested `AGENTS.md` files,
the set of nested `CLAUDE.md` shims and the working-root list above to be equal,
each shim to be exactly `@AGENTS.md` and a newline, and each nested `AGENTS.md`
to contain no `@` import line.

## 관계와 출처

### 관련 문서

- [Agent Governance Hub](../README.md)
- [Claude Provider Notes](../../.claude/provider.md)
- [Codex Provider Notes](../../.codex/provider.md)
- [Runtime Coverage Matrix](runtime-coverage.md)

### 외부 근거

No external source sets this contract; each provider note links the native loading
documentation it relies on.
