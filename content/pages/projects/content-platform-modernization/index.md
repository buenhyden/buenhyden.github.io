---
type: content/project
status: active
locale: ko
slug: content-platform-modernization
legacySlug: project-3
title: "콘텐츠 제작 플랫폼 고도화"
description: "콘텐츠 상태·검색·비동기 처리를 함께 다듬은 백엔드 개선 작업입니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
draft: false
domain: "Backend & Database"
period: "2022.06–2023.12"
year: "2023"
role: "백엔드 아키텍처·검색/비동기 고도화"
featuredRank: 2
stack:
  - "Python"
  - "Django"
  - "Django REST Framework"
  - "Celery"
  - "Redis"
  - "MySQL"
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
url: /projects/content-platform-modernization/
---

2022년 1월부터 2023년 4월까지 수어 콘텐츠 제작 플랫폼의 관리 기능과 번역 작업용 백엔드를 개선했습니다. 기능을 덧붙이기 전에 서비스·사용자·콘텐츠의 상태를 다시 정의하고 저장 로직을 수정했습니다.

## 검색과 작업 처리

OpenSearch 검색과 데이터베이스·검색엔진 간 동기화를 구현했습니다. Celery와 Redis를 이용한 비동기 처리, API 문서화, 테스트 환경 구성도 함께 맡았습니다. 데이터가 저장된 상태와 검색에 나타나는 상태를 구분해 다루는 작업이었습니다.

## 결과와 후속 상태

공개 프로필에는 개발 시간 50% 단축, 처리 속도 30% 향상, 오검색 30% 감소로 정리했습니다. 개발과 사용자 테스트 이후 추가 기능을 검토했지만 다른 프로젝트의 우선순위로 후속 개발은 일시 중단되었습니다.

[공개 프로젝트 기록](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
