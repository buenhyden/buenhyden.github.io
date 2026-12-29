---
type: content/project
status: active
locale: en
slug: content-platform-modernization
legacySlug: project-3
title: "Content production platform modernization"
description: "Backend improvements that reworked content state, search, and asynchronous processing together."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Backend & Database"
period: "2022.01–2023.04"
year: "2023"
role: "Backend Architecture & Search/Async Lead"
featuredRank: 2
stack:
  - "Python"
  - "Django"
  - "Django REST Framework"
  - "Celery"
  - "Redis"
  - "NumPy"
  - "MySQL"
  - "MariaDB"
  - "MongoDB"
  - "OpenSearch"
  - "Azure"
relatedSkills:
  - backend-and-database
  - infra-and-platform
relatedEntries: []
relatedExperiences:
  - accessibility-services-company
toc: false
comments: false
weight: 3
url: /en/projects/content-platform-modernization/
---

Between January 2022 and April 2023, I improved the management features and translation-work backend of an accessibility content production platform. Before adding features, I redefined service, user, and content states and revised the storage logic.

## Search and processing

I implemented OpenSearch queries and synchronization with the database, alongside asynchronous processing with Celery and Redis. API documentation and a test environment were part of the same work. I also normalized the database and migrated it from MySQL to MariaDB. The work meant treating stored content and searchable content as separate states.

## Outcome

Registering content took about 50% less time, the production process became about 30% shorter, and incorrect search results fell by about 30%. After development and user testing, further features were considered, but follow-up development was paused because other projects took priority.

[All projects](/en/projects/) · [Career](/en/about/experiences/)
