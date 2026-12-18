---
type: content/about
status: active
locale: ko
slug: experiences
title: "경력"
description: "접근성 서비스 기업의 백엔드·플랫폼 업무와 공공 보건 연구기관의 유전체 분석 경력을 정리했습니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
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
  - id: accessibility-services-company
    track: career
    company: "접근성 서비스 기업"
    designation: "개발팀 책임 — 백엔드·플랫폼·DevOps"
    working_period: "2018.05–2024.09"
    year: "2018–2024"
    responsibilities:
      - "Django·Flask·FastAPI·Express.js 기반 REST API와 콘텐츠 관리 백엔드를 개발했습니다."
      - "클라우드·온프레미스 환경, Kubernetes 배포, CI/CD와 모니터링을 구성했습니다."
      - "음성·STT 데이터를 분석하고 수어 서비스를 유지보수하며 장애 대응 절차를 문서화했습니다."
    relatedProjects:
      - incident-response-process
      - avatar-sign-language-saas
      - content-platform-modernization
      - sign-language-stt-analysis
      - deaf-emergency-alert-system
      - barrier-free-smart-exhibition
      - multi-cloud-observability
      - sign-language-notification-ops
      - sign-language-content-studio
    relatedSkills:
      - infra-and-platform
      - backend-and-database
      - observability
      - modern-web
      - data-and-analysis
  - id: public-health-research-institute
    track: career
    company: "공공 보건 연구기관"
    designation: "일반연구원"
    working_period: "2014.01–2017.03"
    year: "2014–2017"
    responsibilities:
      - "Samtools·Linux·Python으로 DNA 염기서열 데이터를 전처리하고 분석했습니다."
      - "집단 내 유전변이 빈도와 인구집단 간 빈도 차이를 확인했습니다."
      - "KRGDB 연구에서 공개 데이터베이스를 활용한 변이 어노테이션을 수행했습니다."
    relatedProjects:
      - krgdb-genomic-database
    relatedSkills:
      - data-and-analysis
  - id: home-infrastructure-gitops
    track: personal
    company: "개인 홈 인프라 & GitOps"
    designation: "오픈소스·개인 플랫폼 운영"
    working_period: "2024.10–현재"
    year: "2024–2026"
    responsibilities:
      - "hy-home.docker로 11개 계층 Docker Compose 홈 인프라와 실행 프로필을 관리합니다."
      - "hy-home.k8s로 Linux·k3d·Helm·ArgoCD 기반 로컬 Kubernetes GitOps를 구성합니다."
    relatedProjects:
      - hy-home-docker
      - hy-home-k8s
    relatedSkills:
      - infra-and-platform
      - observability
  - id: continuous-learning-and-writing
    track: personal
    company: "기술 학습·기록 아카이브"
    designation: "기록자 · 오픈소스 학습 저장소 운영"
    working_period: "2025.01–현재"
    year: "2025–2026"
    responsibilities:
      - "hy-home.Learned에서 Python 3.13·uv 기반 재현 가능한 학습 노트와 실험을 관리합니다."
      - "AI 에이전트 메모리·평가·MCP 아키텍처와 웹 디자인 시스템을 정리하고 공개합니다."
    relatedProjects:
      - hy-home-learned
      - project-template-standards
    relatedSkills:
      - ai
      - data-and-analysis
      - modern-web
  - id: fastcampus-data-science
    track: study
    company: "패스트캠퍼스 데이터 사이언스 School 6기"
    designation: "데이터 분석·머신러닝 집중 과정"
    working_period: "2017.08–2017.12"
    year: "2017"
    responsibilities:
      - "Python 데이터 전처리, 통계 분석, 머신러닝 모델링 기초를 체계적으로 학습했습니다."
    relatedProjects: []
    relatedSkills:
      - data-and-analysis
      - ai
  - id: hanyang-ms-life-science
    track: study
    company: "한양대학교 서울캠퍼스 대학원"
    designation: "생명과학 석사"
    working_period: "2015.03–2017.02"
    year: "2015–2017"
    responsibilities:
      - "유전체 변이 데이터 분석과 생명정보학 연구 방법론을 수행했습니다."
    relatedProjects:
      - krgdb-genomic-database
    relatedSkills:
      - data-and-analysis
  - id: hanyang-bs-molecular-life-science
    track: study
    company: "한양대학교 ERICA캠퍼스"
    designation: "분자생명과학 학사"
    working_period: "2007.03–2013.02"
    year: "2007–2013"
    responsibilities:
      - "분자생물학·생화학·유전학 전공 기초를 이수했습니다."
    relatedProjects: []
    relatedSkills:
      - data-and-analysis
toc: false
comments: false
weight: 2
url: /about/experiences/
---

## 접근성 서비스 기업 · 2018.05–2024.09

개발팀 책임으로 Python·Node.js 백엔드와 서비스 운영 환경을 맡았습니다. 콘텐츠 제작 플랫폼, 수어 접근성 서비스, 재난 알림 등 B2G·B2B 서비스가 주요 업무였습니다.

- Django·Flask·FastAPI·Express.js로 관리 API와 서비스 연동을 개발했습니다.
- Azure·NCP·온프레미스 환경의 배포와 CI/CD, Kubernetes 구성을 다뤘습니다.
- OpenSearch 검색, Celery·Redis 비동기 처리와 데이터 동기화를 구현했습니다.
- Prometheus·Grafana 모니터링, 장애 대응 매뉴얼, 음성·STT 분석을 통해 운영을 개선했습니다.

공개 프로필에 기록한 백엔드·플랫폼 경력은 6년 5개월입니다. 프로젝트별 역할과 성과는 [실무 프로젝트](/projects/)에서 볼 수 있습니다.

## 공공 보건 연구기관 · 2014.01–2017.03

이 기관에서는 일반연구원으로 일하며 유전체 데이터를 전처리하고 분석했습니다. Linux·Python·Samtools를 사용해 변이 빈도와 인구집단 간 차이를 확인하고 KRGDB 연구의 변이 어노테이션에 참여했습니다.

## 이후에 이어 가는 일

Compose 홈 인프라와 로컬 Kubernetes·GitOps를 공개 저장소로 관리하고 있습니다. 데이터 파이프라인과 AI 도구, 웹 화면 학습도 함께 기록합니다. 구체적인 구성은 [개인 프로젝트](/projects/), 최근 활동은 [GitHub](https://github.com/buenhyden)에서 이어 볼 수 있습니다.
