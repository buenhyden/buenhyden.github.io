---
type: content/entry
status: active
locale: en
slug: gitops-reconciliation
title: When the State in Git Diverges from the Cluster
description: Separates what automated sync, selfHeal, and prune each control, and what to verify separately during progressive delivery and rollbacks.
date: "2026-12-29"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-09
cover: /images/content/gitops-reconciliation/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: infra
categories:
  - dev
tags:
  - gitops
  - kubernetes
toc: true
comments: true
url: /en/entries/gitops-reconciliation/
---

# When the State in Git Diverges from the Cluster

## Overview

Pushing manifests to Git does not by itself keep a cluster in that state. You need to verify which controller reads which repository path, with what permissions, and under which sync settings it applies differences.

## Reader Question and Scope

How do you verify the state recorded in Git, cluster synchronization, and rollout promotion separately?

This article distinguishes reconciliation, selfHeal and prune, promotion or abort signals, and recovery boundaries.

## Concepts and Connections

### What synchronization handles

In GitOps, a controller continuously compares the versioned desired state with the live state. In Argo CD, automated synchronization must be enabled in the sync policy, and it runs when Git and the cluster diverge and the application becomes OutOfSync. Whether a Git commit exists, whether synchronization succeeded, and whether user requests are served properly are separate things to check. Argo CD's sync status only tells you whether Git and the cluster match, so request handling must be verified separately through service metrics.

### Treat selfHeal and prune separately

By default, Argo CD does not trigger an automated sync solely because of changes made directly in the live cluster. To revert those changes automatically, you have to check the selfHeal setting. Pruning resources removed from Git is also a separate option. Grouping manual-drift reversion and resource deletion under a single label like "auto-recovery" makes it easy to miss unintended behavior.

Suppose Git specifies `replicas: 3`, and someone scales it up to 5 with `kubectl`. With only automated sync enabled, Argo CD reports that the two states differ, but it does not revert the cluster for that live change alone. Still, if a later commit triggers an automated sync, the value in Git can be reapplied even without selfHeal. With selfHeal enabled, Argo CD reverts the count back to 3 without waiting for a new commit. Either way, if an emergency change made directly in the cluster should stay, you have to record it in Git as well. Conversely, deleting a manifest from Git leaves the live resource in the cluster unless prune is enabled.

## Conditions and Limits

### Progressive delivery requires observable conditions

Matching the desired state is a different decision from deciding whether a new version is safe to roll out further. You need explicit signals for promotion and abort decisions, such as error rate, latency, and core task success rate. When you use a Rollout resource instead of a Deployment and attach an analysis with metrics and success and failure conditions to its strategy, Argo Rollouts Analysis evaluates those metrics: it continues the rollout on success, aborts on failure, and pauses on an inconclusive result. When a rollout pauses, a person decides whether to continue or abort. Aborting a rollout still leaves the new version in Git, so you must also revert Git.

### Rollbacks start in Git

You cannot use Argo CD's built-in rollback feature while automated sync is enabled on an application. To return to an earlier state, either revert the change in Git so the revert commit syncs, or disable automated sync first. Even after reverting Git, resources created by the reverted change remain in the cluster unless prune is enabled, so you have to check and remove them separately. If you disabled automated sync to roll back, turning automated sync back on before fixing Git can redeploy the broken version.

When an automated sync fails, Argo CD retries it up to five times by default. If it still fails, Argo CD does not start another automated sync for the same commit and parameters. That is why you also need alerts that surface sync failures.

A Git revert only restores manifests; it does not undo a database migration that already ran or restore deleted data. When a change touches persistent data, prepare a separate recovery procedure. No cluster sync or canary verification was run for this article.

## References

- [Argo CD · Automated Sync Policy](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/)
- [Argo Rollouts · Analysis](https://argoproj.github.io/argo-rollouts/features/analysis/)
- [Argo CD 3.6.7 · appcontroller.go](https://github.com/argoproj/argo-cd/blob/v3.6.7/controller/appcontroller.go#L2725)
