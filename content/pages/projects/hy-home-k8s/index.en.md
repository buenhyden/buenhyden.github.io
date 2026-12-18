---
type: content/project
status: active
locale: en
slug: hy-home-k8s
legacySlug: project-12
title: "hy-home.k8s · Local Kubernetes and GitOps"
description: "Manages the desired state of a local Linux, Docker, and k3d platform through ArgoCD."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2025.01–Present"
year: "2026"
role: "Local Kubernetes & GitOps Platform Builder"
stack:
  - "Linux"
  - "Docker"
  - "k3d"
  - "Kubernetes"
  - "Helm"
  - "ArgoCD"
  - "External Secrets"
  - "OpenBao"
externalLinks:
  - type: github
    url: "https://github.com/buenhyden/hy-home.k8s"
    label:
      ko: "GitHub 저장소"
      en: "GitHub Repository"
relatedSkills:
  - infra-and-platform
  - observability
relatedEntries: []
relatedExperiences:
  - home-infrastructure-gitops
toc: false
comments: false
weight: 12
url: /en/projects/hy-home-k8s/
---

This repository extends my home infrastructure work into Kubernetes delivery and state management. Its documented runtime is a multi-node k3d cluster on Linux with Docker.

## From Git to the cluster

ArgoCD App-of-Apps, AppProject, and ApplicationSet organize platform and application declarations. With Adminer as the reference workload, I documented the paths and permissions for onboarding new applications.

## External dependencies

The repository defines connections to OpenBao through External Secrets and to external PostgreSQL and Valkey services. Those external runtimes are managed separately. AWS and Azure reference assets are also kept apart from any record of actual cloud deployments.

[README and GitOps configuration](https://github.com/buenhyden/hy-home.k8s)

[All projects](/en/projects/) · [Career](/en/about/experiences/)
