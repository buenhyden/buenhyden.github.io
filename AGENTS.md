# AGENTS.md

Common project entry for every agent runtime in this repository, which builds,
renews and delivers the standalone public blog at `https://buenhyden.github.io/`.
Common policy and procedures live in `.agents`; each provider root holds only
its native binding.

## Load Order

1. Read `.agents/README.md` and the minimum policies selected by its router.
2. Read `RTK.md` for shell command execution.
3. Read `.agents/skills/README.md` to select a relevant procedure, then read its
   canonical `SKILL.md` before using it.
4. Read the selected common Role and `.agents/governance/scopes.md` before
   delegating or acting.
5. Read your provider binding: Codex reads `.codex/README.md` and
   `.codex/provider.md`; Claude loads this file from `CLAUDE.md` and reads
   `.claude/CLAUDE.md` and `.claude/provider.md`; Antigravity discovers
   `.agents/hooks.json`, `.agents/agents/` and `.agents/skills/`.
6. Before working under a working root that has its own `AGENTS.md` (the list
   is in `.agents/governance/runtime-entry.md`), read that file, and the nearer
   stage file too when one exists. It names the root's Roles, Skills, policies
   and checks. `content/` has no `AGENTS.md`: published posts arrive only by a
   publication pull request, reviewed by the Roles named in
   `.agents/governance/scopes.md`. Native loading is partial: Claude loads it through the root's
   `CLAUDE.md` shim only after a read in that root, and Codex loads only the
   files between the Git root and its start directory. Hook context naming the
   applicable files is a reminder; the read is still yours.

## Core Rules

- Work inside the approved scope. The owning Task records execution, evidence
  and criterion decisions; a Role, Skill, memory or path mention grants no
  approval.
- Select the narrow verification the quality policy names and report actual
  commands and results, including failures and checks not run.
- Never fabricate approvals, results or independent reviews. Shared workspace
  memory is context, never evidence.
- Push, merge, release, deployment and merging a publication pull request need
  their owners' explicit approval.
- Governance terms such as approval, acceptance, evidence, Task and KEEP mean
  what the [Repository Vocabulary](.agents/knowledge/glossary.md) defines.
  Read it when a term's meaning decides an action; each term's Policy Owner
  holds the procedure.
