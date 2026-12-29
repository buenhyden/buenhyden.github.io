---
type: content/project
status: active
locale: ko
slug: multi-cloud-observability
legacySlug: project-7
title: "멀티 클라우드·온프레미스 모니터링"
description: "환경마다 흩어진 상태 수집·대시보드·알림을 연결했습니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Observability"
period: "2021.09–2022.02, 2022.09–2023.06"
year: "2023"
role: "멀티 클라우드·온프레미스 모니터링 구축(DevOps)"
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
url: /projects/multi-cloud-observability/
---

2021년 9월~2022년 2월, 2022년 9월~2023년 6월에 Azure·NCP·온프레미스 환경의 모니터링을 구성했습니다. 서버와 네트워크가 여러 환경에 나뉘어 있어 상태를 한 흐름으로 확인하는 데 초점을 맞췄습니다.

## 수집과 알림

Node Exporter로 호스트 지표를, Blackbox Exporter로 외부에서 확인하는 응답 상태를 수집했습니다. Prometheus와 Grafana로 대시보드를 구성하고 Alertmanager를 통해 알림을 연결했습니다. 데이터베이스·검색·큐의 상태는 클라우드 자체 모니터링으로 확인했습니다. 사내 관제 서버 구축도 맡았습니다.

## 결과

모니터링 범위를 서버 기준 4배로 확대했습니다. 지표를 더 수집하는 데서 그치지 않고 이상을 발견한 뒤 대응할 수 있는 관제 흐름을 만드는 작업이었습니다. 복구 시간 단축은 [장애 대응 프로세스](/projects/incident-response-process/)에 적었습니다.

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
