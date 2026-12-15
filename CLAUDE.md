# CLAUDE.md

Claude Code entry shim for this repository. The common project entry is AGENTS.md;
Claude-native configuration and transport live in .claude.

## Load Order

These imports resolve relative to this root file. Load the common entry and the
shared router first, then the Claude-native binding.

@AGENTS.md
@.agents/README.md
@RTK.md
@.claude/CLAUDE.md
@.claude/provider.md

## Adapter Boundary

The common router owns policy selection. Claude settings bind its native events
to the shared script core; native files cannot redefine common approval or scope.
