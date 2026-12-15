---
type: content/about
status: active
locale: en
comments: false
date: "2026-10-23T09:00:00+09:00"
description: Manages the desired state of a local Linux, Docker, and k3d platform through ArgoCD.
draft: false
link: https://github.com/buenhyden/hy-home.k8s
slug: project-12
stack:
  - Linux
  - Docker
  - k3d
  - Kubernetes
  - Helm
  - ArgoCD
  - External Secrets
  - OpenBao
title: hy-home.k8s · Local Kubernetes and GitOps
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-12/
weight: 12
translation_review:
  reviewer: "claude/translation-fidelity"
  date: "2026-11-08"
  source: "sha256:17cb10d7f81e7f5ac41ce02b9211d993e34b228029ff59deb17e533086c8948c"
  result: approved
---

This repository extends my home infrastructure work into Kubernetes delivery and state management. Its documented runtime is a multi-node k3d cluster on Linux with Docker.

## From Git to the cluster

ArgoCD App-of-Apps, AppProject, and ApplicationSet organize platform and application declarations. With Adminer as the reference workload, I documented the paths and permissions for onboarding new applications.

## External dependencies

The repository defines connections to OpenBao through External Secrets and to external PostgreSQL and Valkey services. Those external runtimes are managed separately. AWS and Azure reference assets are also kept apart from any record of actual cloud deployments.

[README and GitOps configuration](https://github.com/buenhyden/hy-home.k8s)

[All projects](/en/about/projects/) · [Career](/en/about/experiences/)
