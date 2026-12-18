---
type: content/about
status: active
locale: "{{LOCALE}}"
slug: experiences
title: "{{TITLE}}"
description: "{{DESCRIPTION}}"
date: "{{ISO_DATE}}"
updated: "{{ISO_DATE}}"
draft: false
tracks:
  - career
  - personal
  - study
antiHarvestContact:
  obfuscatedEmail: true
  requireInteraction: true
  hideRawMailtoInHtml: true
experiences:
  - id: "{{EXPERIENCE_ID}}"
    track: career
    company: "{{ORGANIZATION}}"
    designation: "{{ROLE}}"
    working_period: "{{PERIOD}}"
    year: "{{YEAR}}"
    responsibilities:
      - "{{RESPONSIBILITY}}"
    relatedProjects:
      - "{{PROJECT_SLUG}}"
    relatedSkills:
      - "{{SKILL_SLUG}}"
toc: false
comments: false
weight: 2
url: "/about/experiences/"
---

## {{ORGANIZATION}} · {{PERIOD}}

{{EXPERIENCE_BODY}}
