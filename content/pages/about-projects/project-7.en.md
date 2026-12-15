---
type: content/about
status: active
locale: en
comments: false
date: "2026-10-23T09:00:00+09:00"
description: Connected metrics, dashboards, and alerts across cloud and on-premises environments.
draft: false
slug: project-7
stack:
  - Prometheus
  - Grafana
  - Alertmanager
  - Node Exporter
  - Blackbox Exporter
  - Linux
  - Azure
  - NCP
title: Multi-cloud and on-premises monitoring
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-7/
weight: 7
translation_review:
  reviewer: "claude/translation-fidelity"
  date: "2026-11-08"
  source: "sha256:8cec6b25547004d909930258a9693d6fcf2016efbe6782ebef76b5083dd2caaa"
  result: approved
---

I configured monitoring for Azure, NCP, and on-premises services in September 2021–February 2022 and September 2022–June 2023. The goal was to make server and network status visible across separate environments.

## Collection and alerting

Node Exporter collected host metrics and Blackbox Exporter checked externally visible responses. Prometheus, Grafana, and Alertmanager connected collection, dashboards, and notifications. I also built the on-premises monitoring server.

## Result

My public profile records 300% wider monitoring coverage and a 30% reduction in MTTR. Beyond collecting more metrics, the work built a monitoring flow that lets the team respond once something looks wrong.

[Public project record](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[All projects](/en/about/projects/) · [Career](/en/about/experiences/)
