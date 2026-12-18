---
type: content/project
status: active
locale: ko
slug: hy-home-docker
legacySlug: project-11
title: "hy-home.docker · Docker Compose 홈 인프라"
description: "11개 계층의 Compose 서비스 선언과 선택 프로필·운영 절차를 관리합니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2024.10–Present"
year: "2026"
role: "개인 홈 인프라 설계·운영"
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
url: /projects/hy-home-docker/
---

홈 서버에 서비스를 추가하다 보면 실행 명령보다 설정과 의존성을 찾는 일이 더 번거로워집니다. hy-home.docker는 그 구성을 Docker Compose와 문서로 함께 관리하는 개인 저장소입니다.

## 서비스 선택과 실행

루트 Compose의 include를 통해 게이트웨이부터 실험 도구까지 11개 계층의 서비스 정의를 모읍니다. HOME·core 같은 실행 프로필을 명시적으로 선택하고 서비스마다 필요한 환경과 비밀값의 준비 조건을 확인하도록 구성했습니다.

## 구성과 검사를 같이 두기

요구사항·설계·작업·운영 기록을 서비스 선언과 연결하고 구조 검사와 CI 게이트로 구성이 어긋나는 지점을 확인합니다. 저장소의 서비스 선언 수를 실제 상시 운영 규모로 세지는 않습니다. 실행 조합과 복구 확인은 별도 기록으로 남깁니다.

[README와 현재 구성](https://github.com/buenhyden/hy-home.docker)

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
