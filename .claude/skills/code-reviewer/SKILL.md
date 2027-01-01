---
name: "code-reviewer"
description: "Full pipeline for automated code review. An agent team collaborates to systematically review 4 domains: style, security, performance, and architecture. Use this skill for any code review task including 'review this code', 'look at this code', 'code inspection', 'PR review', 'code quality analysis', 'security review', 'performance review', 'architecture review', 'code style check', etc. Also supports requests for specific domains only. Do NOT use for a publication pull request (use publication-pull-request-review). Note: actual CI/CD integration, auto-fix, and Git commit/merge operations are outside the scope of this skill."
metadata:
  title: "Code Reviewer — Automated Code Review Pipeline"
  version: "1.10.9"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-CODE-REVIEWER"
---

# Code Reviewer — Automated Code Review Pipeline

## Trigger

### When to Use

This shared skill contract owns the `code-reviewer` procedure. `.claude/skills/code-reviewer` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/code-reviewer/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

This pipeline reviews and reports; it does not implement findings. Findings go
back to the existing writer, and actual CI/CD integration, auto-fix and Git
commit/merge operations are outside its scope. A domain-only request reviews
only the selected domain; unselected domains are outside the requested scope,
not failed reviews.

## Procedure

### Steps

- The target code: file paths, a PR number, a diff or a directory.
- The language/framework, auto-detected or user-specified.
- Optional review scope, context (PR description, related issues, change
  rationale) and team style guide, packaged as `handoff:review-input`.
- Existing user-provided artifacts, passed by reference or message.

Working Rules:

An agent team systematically reviews code across style, security, performance, and architecture.

Extension skills that enhance each agent's domain expertise:

| Skill                    | Target Agent                               | Role                                                                                |
| ------------------------ | ------------------------------------------ | ----------------------------------------------------------------------------------- |
| `vulnerability-patterns` | security-analyst                           | Repository CWE patterns, reachable entry/sink evidence and safe alternatives        |
| `refactoring-catalog`    | architecture-reviewer, performance-analyst | Observed symptoms, behavior-preserving changes, caller risk and regression evidence |

| Strategy      | Method                               | Purpose                                                                                |
| ------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| Handoff-based | `handoff:<label>` via agent messages | Share primary review artifacts without repository scratch files, except the input diff |
| Message-based | orchestrator relays to a reviewer    | Key information and additional analysis requests                                       |
| Task-based    | owning Task progress                 | Progress tracking, dependency management                                               |

Handoff label convention: `handoff:<domain>-review`.

Every domain review states its findings and verdict through
[`../../prompts/review-change.md`](../../../.agents/prompts/review-change.md): a severity of
CRITICAL, HIGH, MEDIUM or LOW, a
path and line that exist at the reviewed commit, the concrete failure predicted,
and the criterion threatened, then an `approve`, `warn` or `block` verdict derived
from them by that contract's rule. review-synthesizer combines those findings
without changing their severity; it does not introduce a verdict the findings
do not support.

Runtime and Handoff Acceptance:

Map delegation and targeted messages to the active runtime's available,
authorized primitives. The controller records progress in the owning Task;
missing native support is an adapter gap, not an invented successful call.
Accept a handoff only when its label, source revision, scoped paths, actual
outputs, required checks and unresolved items agree. A label alone is not
proof. Required failed/skipped/unavailable work blocks final acceptance;
retain useful partial results without calling the requested workflow complete.

Execution Mode:

**Agent Team** — up to 5 read-only reviewers. They cannot message each other, so each returns its handoff to the orchestrator, which passes on what another reviewer needs.

| User Request Pattern            | Execution Mode        | Agents Deployed                                                         |
| ------------------------------- | --------------------- | ----------------------------------------------------------------------- |
| "Review this code", "PR review" | **Primary Review**    | One reviewer, plus the specialist for each dimension the change reaches |
| "Full review", explicitly       | **Full Review**       | All 5 agents                                                            |
| "Security review only"          | **Security Mode**     | security-analyst + review-synthesizer                                   |
| "Analyze performance"           | **Performance Mode**  | performance-analyst + review-synthesizer                                |
| "Architecture review"           | **Architecture Mode** | architecture-reviewer + review-synthesizer                              |
| "Just check code style"         | **Style Mode**        | style-inspector + review-synthesizer                                    |

**PR Review**: When a PR number is provided, extract the diff and focus review on changed code. Reference full file context but concentrate the review on the diff.

Agent Composition:

| Agent                 | File                                     | Role                                                                                                    |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| style-inspector       | `.agents/roles/style-inspector.md`       | Semantic naming, readability, comments, pattern consistency (formatting/lint delegated to Oxfmt/Oxlint) |
| security-analyst      | `.agents/roles/security-analyst.md`      | Vulnerabilities, injection, authentication, data exposure                                               |
| performance-analyst   | `.agents/roles/performance-analyst.md`   | Complexity, memory, concurrency, queries                                                                |
| architecture-reviewer | `.agents/roles/architecture-reviewer.md` | Design patterns, SOLID, dependencies, coupling                                                          |
| review-synthesizer    | `.agents/roles/review-synthesizer.md`    | Priority synthesis, conflict resolution, final verdict                                                  |

Workflow:

Phase 1: Preparation (Performed directly by the orchestrator):

1. Extract from user input:
   - **Target Code**: File paths, PR number, diff, directory
   - **Language/Framework**: Auto-detect or user-specified
   - **Review Scope** (optional): If only specific domains were requested
   - **Context** (optional): PR description, related issues, change rationale
   - **Style Guide** (optional): Team-specific conventions
2. Package the scope and source references as `handoff:review-input`. When a reviewer
   has no shell, save the diff under `.workspace/` and pass its path; always pass the
   base and head revisions.
3. Identify the target code and determine the review scope.
4. Pass existing user-provided artifacts by reference or message and skip the corresponding phase.
5. Determine the **execution mode** based on the scope of the request.

Phase 2: Team Assembly and Execution:

| Order | Task                 | Owner                 | Dependencies | Artifact                      |
| ----- | -------------------- | --------------------- | ------------ | ----------------------------- |
| 1a    | Style Review         | style-inspector       | None         | `handoff:style-review`        |
| 1b    | Security Review      | security-analyst      | None         | `handoff:security-review`     |
| 1c    | Performance Review   | performance-analyst   | None         | `handoff:performance-review`  |
| 1d    | Architecture Review  | architecture-reviewer | None         | `handoff:architecture-review` |
| 2     | Comprehensive Review | review-synthesizer    | Tasks 1a-1d  | `handoff:review-summary`      |

Primary Review is the default. The required review follows the change's tier in
[Review Evidence Grades](../../../docs/00.workspace/04.quality/0002-quality.md#review-evidence-grades):
a low-risk change needs no agent here. One read-only reviewer receives the
[Change Review Contract](../../../.agents/prompts/review-change.md) inputs once. A
specialist joins only for a dimension the changed paths reach, such as
security-analyst for a trust boundary or performance-analyst for a hot path, and
reviews that dimension alone. No two reviewers read the whole diff for the same
dimension, and none re-runs a check whose result it was given.

In Full Review, tasks 1a-1d run in parallel. A domain-only mode selects only
that domain and the synthesizer from the Execution Mode table. Unselected
domains are outside the requested scope, not failed required reviews; missing
selected reviewers still block acceptance.

**What the orchestrator passes on:**

- From style-inspector: sensitive information in comments to security-analyst, complex functions to performance-analyst
- From security-analyst: the cost of a security measure to performance-analyst, authentication structure to architecture-reviewer
- From performance-analyst: structural bottlenecks to architecture-reviewer
- review-synthesizer integrates all reviews and names any cross-domain conflict; the orchestrator asks the relevant analyst again

Phase 3: Integration and Final Artifacts:

Organize the final artifacts based on the comprehensive report:

1. Verify every required review handoff against the acceptance contract above,
   including checked and unchecked scope. A failed required reviewer prevents
   `approve` even when the available reviewers found no defect.
2. Determine the final verdict (`approve`, `warn` or `block`) by the
   [Change Review Contract](../../../.agents/prompts/review-change.md) rule
3. Report the final summary to the user

Examples:

Normal Flow:

**Prompt**: "Do a full code review of this Next.js static blog PR" + changed files (`src/lib/content-loader.ts`, `src/components/EntryReaderView.tsx`)
**Expected Result**:

- Style: Semantic naming, cognitive complexity, comment accuracy, TypeScript/Next.js pattern consistency (no manual Oxfmt/Oxlint overlap)
- Security: `rehype-sanitize` XSS boundaries, `safe-json-ld.ts` escaping, URL protocol allowlists, public-boundary leakage
- Performance: Static export bundle weight, CLS-safe media/ad containers, unnecessary client-side hydration or re-renders
- Architecture: Static export (`output: 'export'`) invariants, `ko`/`en` locale isolation, `@buenhyden/design-system` boundaries
- Comprehensive: Unified priorities, final verdict, action items

Existing File Flow:

**Prompt**: "Review only the security of this PR" + PR diff
**Expected Result**:

- Security mode: deploy security-analyst + review-synthesizer
- Diff-focused review, full file context for reference
- Skip style-inspector, performance-analyst, architecture-reviewer

Error Flow:

**Prompt**: "Look at this code" + single file (under 100 lines)
**Expected Result**:

- Small codebase -> Architecture review shifts to function separation/module design perspective
- Run a Primary Review; add a specialist only for a dimension the file reaches
- Comprehensive report notes "single file review, architecture assessment limited"

### Failure Handling

| Error Type              | Strategy                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| Language not identified | Auto-detect from file extensions + code patterns                                                           |
| Large codebase          | Focus on changed or core files; note the scope in the review report                                        |
| Agent failure           | Retry once within budget; a missing required domain review blocks acceptance and is reported as incomplete |
| Cross-domain conflict   | review-synthesizer performs trade-off analysis and renders verdict                                         |
| Insufficient context    | Review based on code alone if no PR description or issue number; note limitations                          |

Resume Boundary:

Apply [the common resume decision](../../../.agents/governance/agent-operation.md#resume-decision)
at provider/session or write-owner transitions. It invokes the handoff validation
Skill and stops writes on exits 3/4/2; PASS preserves this procedure's own gates.

Retain the selected review domains and reviewed revision. Required reviewer failure remains incomplete; return findings to the existing writer without implementing them.

## Outputs

### Artifacts

- One `handoff:<domain>-review` per selected domain (`handoff:style-review`,
  `handoff:security-review`, `handoff:performance-review`,
  `handoff:architecture-review`), each with findings and a verdict under the
  [Change Review Contract](../../../.agents/prompts/review-change.md).
- `handoff:review-summary` from review-synthesizer and the final summary with
  its `approve`, `warn` or `block` verdict, reported to the user. The existing
  writer receives the findings to act on.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

The review report is accepted against its handoff acceptance contract; this read-only command confirms the reviewed change set matches the scope the report names:

```bash
git diff --stat <base>...<head>
```

Only when this Skill's own definition, resources or projection change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

Completion covers every selected domain review accepted against the handoff
acceptance contract, a final verdict derived by the Change Review Contract rule
and the summary reported to the user. A failed required reviewer leaves the
review incomplete. The existing writer owns the fixes; this pipeline does not
implement them.
