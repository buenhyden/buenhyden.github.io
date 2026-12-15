---
type: content/about
status: active
locale: en
comments: false
date: "2026-10-23T09:00:00+09:00"
description: Processed CAP XML alerts and delivered notifications by user preferences and region.
draft: false
slug: project-5
stack:
  - Python
  - Requests
  - Pandas
  - MySQL
  - MongoDB
  - Firebase Cloud Messaging
  - Azure
  - Nginx
title: Emergency notifications for deaf users
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-5/
weight: 5
translation_review:
  reviewer: "claude/translation-fidelity"
  date: "2026-11-08"
  source: "sha256:96320a13b4885df79a10639397190ccf37cdb21a29426a8c44c378bb9091c869"
  result: approved
---

From April 2021 to December 2022, I developed the mobile-app management server and information-delivery features for a disaster-safety alert service. My responsibility ran from receiving disaster information to dispatching it to user devices.

## Ingestion and delivery

The server detected incoming CAP XML, preprocessed and stored it, checked notification preferences and region, and sent messages through FCM. I also prepared Swagger documentation and a cloud test environment.

## Delivery scope

The project was completed and Android, iOS, and wearable applications were registered. App screens and on-device applications were outside my scope; my contribution was the server functionality connected to them.

[Public project record](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[All projects](/en/about/projects/) · [Career](/en/about/experiences/)
