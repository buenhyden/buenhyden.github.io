---
type: content/project
status: active
locale: en
slug: hy-home-docker
legacySlug: project-11
title: "hy-home.docker · Compose home infrastructure"
description: "Maintains 11 layers of Compose service definitions, selectable profiles, and operating procedures."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2024.10–Present"
year: "2026"
role: "Personal Home Infrastructure Architect"
stack:
  - "Linux"
  - "Docker Compose"
  - "Bash"
  - "GitHub Actions"
  - "Traefik"
  - "OpenBao"
externalLinks:
  - type: github
    url: "https://github.com/buenhyden/hy-home.docker"
    label:
      ko: "GitHub 저장소"
      en: "GitHub Repository"
relatedSkills:
  - infra-and-platform
  - observability
relatedEntries:
  - mcp-architecture-host-client-server
relatedExperiences:
  - home-infrastructure-gitops
toc: false
comments: false
weight: 11
url: /en/projects/hy-home-docker/
---

As I add services to a home server, finding their settings and dependencies takes more effort than running them. This personal repository keeps Docker Compose definitions and their operating context together.

## Choosing services

The root Compose file uses include to assemble 11 layers, from gateway services to experimental tools. Profiles such as HOME and core are selected explicitly, with environment and secret prerequisites checked before use.

## Keeping configuration understandable

Requirements, design decisions, tasks, and operating notes sit alongside service definitions. Structural checks and CI gates look for inconsistencies. I do not count declared services as the size of what actually runs; running combinations and recovery checks are recorded separately.

[README and current configuration](https://github.com/buenhyden/hy-home.docker)

[All projects](/en/projects/) · [Career](/en/about/experiences/)
