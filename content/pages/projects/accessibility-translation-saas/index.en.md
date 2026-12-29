---
type: content/project
status: active
locale: en
slug: accessibility-translation-saas
legacySlug: project-2
title: "Public-sector accessibility translation service"
description: "Handled a public-sector SaaS service from its APIs to Kubernetes delivery and security certification work."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2023.04–2024.09"
year: "2024"
role: "API Design & NCP Kubernetes Delivery Lead, DevOps, FDE"
featuredRank: 1
stack:
  - "Python"
  - "Flask"
  - "Node.js"
  - "Express.js"
  - "MySQL"
  - "Redis"
  - "NCP"
  - "Kubernetes"
  - "Docker"
  - "Nginx"
relatedSkills:
  - infra-and-platform
  - backend-and-database
  - observability
relatedEntries: []
relatedExperiences:
  - accessibility-services-company
toc: false
comments: false
weight: 2
url: /en/projects/accessibility-translation-saas/
---

From April 2023 to September 2024, I developed the backend and platform for a public service that turns text into accessible content. My work covered content, user, and service APIs, content delivery, and Swagger documentation. I separated tenancy and access policies for each institution, and implemented timeouts and a circuit breaker so that failed external calls would not spread.

## Delivery environment

I worked with NCP VPC and NKS, CPU/memory-based HPA, disruption budgets, and pod placement. I also integrated the API gateway's authentication, request limits, and quotas. SourceCommit, SourceBuild, and SourceDeploy automated delivery with an approval step, and I applied canary and blue-green deployments with a rollback procedure. Redis served as the cache. I also standardized backups and checked performance criteria with k6. Harbor, Minikube, and Docker supported internal testing.

## Security certification

I handled technical responses during a public-cloud security review, and the service obtained the certification. This is a service-level outcome; my contribution was backend and infrastructure work.

[All projects](/en/projects/) · [Career](/en/about/experiences/)
