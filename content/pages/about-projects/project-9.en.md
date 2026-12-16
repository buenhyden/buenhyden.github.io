---
type: content/about
status: active
locale: en
comments: false
date: "2026-10-23T09:00:00+09:00"
description: Built content CRUD, upload and state handling, and animation-module integration.
draft: false
slug: project-9
stack:
  - Python
  - Django
  - Django REST Framework
  - MySQL
  - AWS
  - Azure
  - Nginx
  - Linux
title: Sign-language content production platform
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-9/
weight: 9
translation_review:
  reviewer: "claude/translation-fidelity"
  date: "2026-11-10"
  source: "sha256:1ec11008bfaa285eea455c4d07fa3cbcc4c853d1ded449de9e6fe5747fb554e8"
  result: approved
---

From May 2019 to January 2021, I built the backend for a sign-language content production and translation platform, including CRUD, tags, uploads, and task-state management.

## Connecting production work

I integrated an external animation-management module and updated the database when uploaded files arrived. An AWS proof of concept preceded deployment on Azure; the work also included Nginx weighted upstream configuration.

## What followed

The platform gave deaf team members a way to participate in translation work for each piece of content. Later improvements to management, search, and asynchronous processing are covered in the [modernization project](/en/about/projects/project-3/).

[Public project record](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[All projects](/en/about/projects/) · [Career](/en/about/experiences/)
