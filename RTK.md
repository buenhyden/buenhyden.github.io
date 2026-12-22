# RTK - Rust Token Killer

> [!TIP]
> **Cross-Agent SSOT**: This file acts as a provider-neutral Single Source of Truth for shell command execution and facts across Claude, Codex, and Antigravity.

**Usage**: Token-optimized CLI proxy for shell commands.

## Rule

Prefer prefixing shell commands with `rtk` when it is available in the active shell.

Run commands that carry a permission rule without the prefix: `npm run test:e2e`,
`npm run quality:gate`, `git push`, `gh` and anything the provider settings ask about or
deny. Those rules match the start of the command, so a prefix would skip them.

If `which rtk` fails, do not block read-only inspection or local verification
solely on the missing proxy. Run the raw command, record that `rtk` was
unavailable, and keep the normal sandbox / approval rules in force.

Examples:

```bash
rtk git status
rtk npm run test:unit
rtk npm run lint
```

## Meta Commands

```bash
rtk gain            # Token savings analytics
rtk gain --history  # Recent command savings history
rtk proxy <cmd>     # Run raw command without filtering
```

## Verification

```bash
rtk --version
rtk gain
which rtk
```

If the verification command reports `rtk not found`, continue with the raw
workspace command and include that fact in the verification summary.
