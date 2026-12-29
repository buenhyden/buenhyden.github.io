---
type: content/project
status: active
locale: en
slug: multi-cloud-observability
legacySlug: project-7
title: "Multi-cloud and on-premises monitoring"
description: "Connected metrics, dashboards, and alerts across cloud and on-premises environments."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Observability"
period: "2021.09–2022.02, 2022.09–2023.06"
year: "2023"
role: "Multi-Cloud & On-Premises Monitoring Lead (DevOps)"
stack:
  - "Prometheus"
  - "Grafana"
  - "Alertmanager"
  - "Node Exporter"
  - "Blackbox Exporter"
  - "Linux"
  - "Azure"
  - "NCP"
relatedSkills:
  - observability
  - infra-and-platform
relatedEntries: []
relatedExperiences:
  - accessibility-services-company
toc: false
comments: false
weight: 7
url: /en/projects/multi-cloud-observability/
---

I configured monitoring for Azure, NCP, and on-premises services in September 2021–February 2022 and September 2022–June 2023. The goal was to make server and network status visible across separate environments.

## Collection and alerting

Node Exporter collected host metrics and Blackbox Exporter checked externally visible responses. Prometheus, Grafana, and Alertmanager connected collection, dashboards, and notifications. The clouds' own monitoring covered databases, search, and queues. I also built the on-premises monitoring server.

## Result

Monitoring coverage grew to four times as many servers. Beyond collecting more metrics, the work built a monitoring flow that lets the team respond once something looks wrong. The shorter recovery time is covered in the [incident response process](/en/projects/incident-response-process/).

[All projects](/en/projects/) · [Career](/en/about/experiences/)
