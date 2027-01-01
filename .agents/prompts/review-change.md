---
title: "Change Review Contract"
version: "1.7.1"
type: "governance/prompt-contract"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROMPT-REVIEW-CHANGE"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Change Review Contract

## 문서 개요

### 목적과 독자

Review a change against the criteria it claims to satisfy, and say what would go
wrong rather than what could be nicer. A finding that cannot name a concrete
failure is an opinion, and this contract does not produce opinions.

The reviewer is read-only. It does not implement the fix, and it does not edit
the change to make its own finding disappear.

Codex reviews require a read-only parent session because custom agents inherit
parent permissions. Claude review agents expose only Read, Glob and Grep;
whole-process isolation remains a separate environment boundary. Verify the
actual boundary before treating a native review as enforced read-only evidence.

### 책임과 적용 범위

This contract owns the one output described under
[Output Contract](#output-contract). It approves nothing and starts no other work.

## 내용 계약

### 입력과 전제

- The change scope as an explicit path list, not a description.
- The acceptance criteria the change claims to satisfy, quoted from the owning
  specification.
- The diff, at a named commit or against a named base. A reviewer without a shell
  cannot produce it: save it under `.workspace/` and give the file path. Without
  it, the review covers the named files, not the change, and says so.
- The commands the implementer says they ran, with their results.
- The recorded risk tier, the dimensions it needs and the scope left unreviewed.
- For a follow-up review, the reviewed revision and its findings.

The controller prepares these once. The reviewer reads them and the source they
name. It does not re-run checks whose results are given, unless it doubts one,
and it does not repeat a passing result as a finding.

### 본문과 규칙

#### Invocation

Read after a non-trivial implementation unit and before that unit's completion
claim. Also read before integration, over the accumulated diff, when several
units are being accepted together.

This contract reviews site changes: code, configuration, tests, scripts,
workflows and governance. A publication pull request is reviewed through the
[publication pull request review Skill](../skills/publication-pull-request-review/SKILL.md)
and its companion content-package and public-boundary checks instead.

#### Retirement

Retire this contract if severity, verdict and evidence become the output of an
executable review tool that the composed gate invokes.

#### Follow-up Review

When a follow-up or carried review is valid, and that a high-risk operator
review always reads the final revision, is owned by
[Review Evidence Grades](../../docs/00.workspace/04.quality/0002-quality.md#review-evidence-grades).
To apply it, list the paths changed between the reviewed and the candidate
revision with `git diff --name-only <reviewed> <candidate>`. For every path it
lists, read the diff from the reviewed revision and the guarantees the earlier
findings touched, widening to the whole relevant scope when the fix changes a
trust boundary or the reviewed base.

#### Output Contract

A finding list, then one verdict.

Each finding carries: a severity of CRITICAL, HIGH, MEDIUM or LOW; a path and
line that exist at the reviewed commit; the concrete failure it predicts, stated
as an input or condition and its wrong outcome; and the acceptance criterion it
threatens, or none when it threatens a stated policy instead.

Severity follows the impact at a reachable input. A permission bypass, data
loss or wrong result that a normal or plausible hostile input under the current
configuration can reach keeps its severity even when it needs that specific
input; give the input. A suspicion without such an input is a question, not a
defect. A preference or an explanation is LOW and blocks nothing. Report one
problem once, at its root location.

The verdict is one of `approve`, `warn` or `block`. `block` requires at least one
CRITICAL finding. `warn` requires at least one HIGH finding and no CRITICAL one.
`approve` requires neither.

Review the current source revision and affected derived knowledge as well as
the patch. Use [fact provenance](../governance/agent-operation.md#fact-provenance-and-invalidation)
to identify expired/deleted-source claims and route repair to their owners.
A different language or output style cannot suppress a failure, unexecuted check
or missing approval. A `warn` verdict never waives a required high-risk fix.

For a document-authority change, the
[risk-based semantic review](../../docs/00.workspace/03.process/0003-documentation.md#language-and-link-rules)
owns the classifications, the operator's separate review and the exception
escalation. Under it, this read-only agent review is advice the
controller resolves or records: it closes no authority change and is never
counted as a human approval. For a medium-risk change it can be the primary
agent review of [Review Evidence Grades](../../docs/00.workspace/04.quality/0002-quality.md#review-evidence-grades)
when it received the exact revision and criteria rather than the author's conclusion. Return one row per suspected dependency:
source path/line and revision, statement, classification, current
owner/evidence, counterexample, decision and unverified scope.

## 적용과 확인

### 적용 방법

Read it when [Invocation](#invocation) says so, and return only the
[Output Contract](#output-contract).

### 확인 기준

- Every finding's path resolves at the reviewed commit.
- Every finding states a failure, not a preference.
- The verdict is derivable from the listed findings by the rule above; a verdict
  that does not follow from them is itself a defect in the review.
- The review reports what it could not check, rather than treating an unread
  surface as clean.

## 관계와 출처

### 관련 문서

- [`README.md`](README.md)
- [`0002-quality.md`](../../docs/00.workspace/04.quality/0002-quality.md)
- [`../governance/agent-operation.md`](../governance/agent-operation.md)

### 외부 근거

No external source applies.
