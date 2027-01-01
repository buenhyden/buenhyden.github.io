---
title: "Commit Message Contract"
version: "1.2.1"
type: "governance/prompt-contract"
status: "active"
owner: "agent-runtime-engineer"
updated: "2027-01-02"
artifact_id: "GOV-PROMPT-COMMIT-MESSAGE"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Commit Message Contract

## 문서 개요

### 목적과 독자

Derive one commit message from the staged change alone. The subject states what
the commit does; the body states why, in the terms a reviewer reading the diff
six months later would need.

This contract requires no network call, no paid model API and no provider
account. An optional paid generator is a different mechanism: before one is
used it declares its trigger, budget, cancellation path and offline
fallback in its own Task under
[`../governance/harness.md`](../governance/harness.md), and it never overwrites
a message a person wrote.

### 책임과 적용 범위

This contract owns the one output described under
[Output Contract](#output-contract). It approves nothing and starts no other work.

## 내용 계약

### 입력과 전제

Exactly these, and nothing else:

- `git diff --cached --stat` for the shape of the change;
- `git diff --cached` for its content;
- the path of the Task that owns the unit.

Unstaged and untracked changes are outside the input. No file outside the staged
set is read to justify the message, and no earlier commit's text is reused. If
the staged set is empty, the contract produces nothing and reports that instead.

### 본문과 규칙

#### Invocation

Read after the work unit's focused checks pass and after staging, immediately
before `git commit`. Not read when the operator supplied a message; that message
stands as written.

#### Retirement

Retire this contract if commit-message derivation moves into a tool that owns
both the input scope and the validation. Repoint
[Git policy](../../docs/00.workspace/03.process/0004-git.md) in the same change.

#### Output Contract

One subject line, then a blank line, then an optional body of hyphen-prefixed
lines, followed by any footer the shared rule accepts. The subject is a
Conventional Commit whose scope, when present, names the surface the diff
actually touches.

The native `commitlint.config.ts` enables the shared grammar rule in
`scripts/lib/git/commit-message-contract.mjs`, which owns the accepted types,
subject length and footer forms, and the `.husky/commit-msg` hook runs
Commitlint with it. This prompt owns no second vocabulary, language or
capitalization rule. Commit checks require the Node version in `.nvmrc` and
the installed dev dependencies.

A body line states a decision, a correction, or a consequence a reviewer cannot
read off the diff. It does not restate the file list, and it does not claim a
check that was not run.

## 적용과 확인

### 적용 방법

Read it when [Invocation](#invocation) says so, and return only the
[Output Contract](#output-contract).

### 확인 기준

- `.husky/commit-msg` runs commitlint over the message and must pass.
- Every path implied by the subject's scope appears in `git diff --cached --name-only`.
- No body line asserts a command result that the owning Task does not record.
- No secret, token, credential-shaped string or private content excerpt appears.

## 관계와 출처

### 관련 문서

- [`README.md`](README.md)
- [Git policy](../../docs/00.workspace/03.process/0004-git.md)
- [`../governance/harness.md`](../governance/harness.md)

### 외부 근거

No external source applies.
