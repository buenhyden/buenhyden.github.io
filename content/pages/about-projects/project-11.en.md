---
type: content/about
status: active
locale: en
comments: false
date: "2026-10-23T09:00:00+09:00"
description: Maintains 11 layers of Compose service definitions, selectable profiles, and operating procedures.
draft: false
link: https://github.com/buenhyden/hy-home.docker
slug: project-11
stack:
  - Linux
  - Docker Compose
  - Bash
  - GitHub Actions
  - Traefik
  - OpenBao
title: hy-home.docker · Compose home infrastructure
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-11/
weight: 11
translation_review:
  reviewer: "claude/translation-fidelity"
  date: "2026-11-08"
  source: "sha256:822e380da827b80a23ec14d60a8409f83d4ebd6f7543e22cf90f848d6521acbd"
  result: approved
---

As I add services to a home server, finding their settings and dependencies takes more effort than running them. This personal repository keeps Docker Compose definitions and their operating context together.

## Choosing services

The root Compose file uses include to assemble 11 layers, from gateway services to experimental tools. Profiles such as HOME and core are selected explicitly, with environment and secret prerequisites checked before use.

## Keeping configuration understandable

Requirements, design decisions, tasks, and operating notes sit alongside service definitions. Structural checks and CI gates look for inconsistencies. I do not count declared services as the size of what actually runs; running combinations and recovery checks are recorded separately.

[README and current configuration](https://github.com/buenhyden/hy-home.docker)

[All projects](/en/about/projects/) · [Career](/en/about/experiences/)
