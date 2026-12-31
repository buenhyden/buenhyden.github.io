---
title: "Deployment from the Approved Commit"
version: "1.0.0"
type: "governance/workspace-architecture-decision"
status: "accepted"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-ADR-0004"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator acceptance of WS-ADR-0004 (2026-12-31)"
---

# Deployment from the Approved Commit

## 문서 개요

### 목적과 독자

This decision records why every deployment builds the site again from the exact
approved commit instead of deploying an artifact of an earlier run. It is written
for maintainers, `devops-implementer` and reviewers who change
`.github/workflows/pages-build-deploy.yml` or want to speed up a deployment.

### 책임과 적용 범위

It covers how a deployed artifact is bound to its source. The steps of a
deployment belong to the [Deploy Runbook](../../../05.operations/03.runbooks/0003-deploy.md),
and the place of each check to the [Quality Policy](../../04.quality/0002-quality.md#ci-gate-placement).

## 내용 계약

### 입력과 전제

A merge into `main` approves the deployment of that commit, as the
[Approval Policy](../../04.quality/0003-approval.md) sets.

### 본문과 규칙

#### 현재 맥락과 결정 동인

The pull request into `main` already builds and tests the site, so the
deployment builds nearly the same content a second time. That looks like waste.
But the pull request builds a temporary merge commit, not the commit on `main`,
and a file name or a successful earlier run does not prove which source an
artifact came from, or that its bytes are unchanged.

#### 검토한 대안

1. **Build whatever the branch points at.** A later push could be deployed
   without its own approval. Rejected.
2. **Deploy the artifact of an earlier run.** It saves one build, but nothing
   proves its source, its builder and its bytes at the point of deployment.
   Rejected.
3. **Build again from the approved commit and deploy only that run's artifact
   (chosen).**

#### 선택된 결정과 이유

The build stops unless `git rev-parse HEAD` equals `BLOG_SOURCE_SHA`, the commit
of the run. The run records the SHA-256 of every file it packs (hidden files are not
packed), compares the packed artifact with that record and deploys only that
artifact.

The result of a passed check may be reused. An artifact may not.

#### 긍정적·부정적 영향 및 후속 조치

- The deployed site can be traced to one approved commit.
- Each deployment pays for one more build.
- Look at this decision again only with a reviewed contract that proves the
  source, the builder and the bytes of a reused artifact where it is consumed.

## 적용과 확인

### 적용 방법

Keep the source comparison before the build in every change of the workflow.

### 확인 기준

`npm run test:workflows` rejects a workflow that drops, weakens or reorders the
comparison. It reads the workflow text; only a hosted run shows the comparison
itself.

## 관계와 출처

### 관련 문서

- `requires`: [Git, CI and Release Delivery](../01.descriptions/0004-git-ci-and-release-delivery.md) — describes the delivery structure this decision binds.
- `operates`: [Deploy Runbook](../../../05.operations/03.runbooks/0003-deploy.md) — carries out and checks a deployment.

### 외부 근거

No external source; the decision rests on the implementation named above.
