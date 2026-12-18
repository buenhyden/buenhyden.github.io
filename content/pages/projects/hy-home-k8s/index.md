---
type: content/project
status: active
locale: ko
slug: hy-home-k8s
legacySlug: project-12
title: "hy-home.k8s · 로컬 Kubernetes와 GitOps"
description: "Linux·Docker·k3d와 ArgoCD로 로컬 플랫폼의 원하는 상태를 관리합니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-10-23T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2025.01–Present"
year: "2026"
role: "로컬 Kubernetes·GitOps 플랫폼 구성"
stack:
  - "Linux"
  - "Docker"
  - "k3d"
  - "Kubernetes"
  - "Helm"
  - "ArgoCD"
  - "External Secrets"
  - "OpenBao"
externalLinks:
  - type: github
    url: "https://github.com/buenhyden/hy-home.k8s"
    label:
      ko: "GitHub 저장소"
      en: "GitHub Repository"
relatedSkills:
  - infra-and-platform
  - observability
relatedEntries: []
relatedExperiences:
  - home-infrastructure-gitops
toc: false
comments: false
weight: 12
url: /projects/hy-home-k8s/
---

Compose로 관리하던 홈 환경에서 Kubernetes의 배포와 상태 관리를 별도로 다루기 위해 시작한 저장소입니다. 현재 README가 설명하는 실행 범위는 Linux 서버의 Docker와 k3d 기반 다중 노드 로컬 클러스터입니다.

## Git에서 클러스터로

ArgoCD의 App-of-Apps·AppProject·ApplicationSet으로 플랫폼과 앱 선언을 관리합니다. Adminer를 참조 워크로드로 두고 새 앱을 어떤 경로와 권한으로 온보딩할지 정리했습니다.

## 외부 서비스와의 경계

External Secrets와 OpenBao 연동, 외부 PostgreSQL·Valkey 연결을 위한 설정과 계약을 다룹니다. 외부 서비스 자체의 생성·운영은 이 저장소 밖의 일입니다. AWS·Azure 참조 자산도 실제 클라우드 배포 이력과 구분해 둡니다.

[README와 GitOps 구성](https://github.com/buenhyden/hy-home.k8s)

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
