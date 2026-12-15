---
type: content/about
status: active
comments: false
date: "2026-10-23T09:00:00+09:00"
description: 공공 SaaS의 API부터 NCP Kubernetes 배포·인증 대응까지 맡았습니다.
draft: false
slug: project-2
stack:
  - Python
  - Flask
  - Node.js
  - Express.js
  - MySQL
  - NCP
  - Kubernetes
  - Docker
  - Nginx
title: 웹 기반 아바타 수어번역 서비스
toc: false
updated: "2026-10-23T09:00:00+09:00"
url: /about/projects/project-2/
weight: 2
---

문장을 아바타 수어 애니메이션으로 제공하는 서비스입니다. 2023년 4월부터 2024년 9월까지 이 서비스의 백엔드와 플랫폼을 개발했습니다. 콘텐츠·사용자·서비스 관리 API, 애니메이션 데이터 전송 서버와 Swagger 문서가 담당 범위였습니다.

## 배포 환경

NCP VPC와 NKS를 중심으로 서비스를 구성했습니다. CPU·메모리를 기준으로 하는 HPA, PDB, 파드 분산 배치를 다루고 API 게이트웨이의 인증·요청 제한·쿼터를 연동했습니다. SourceCommit·SourceBuild·SourceDeploy로 배포를 자동화하고 사내에는 Harbor·Minikube·Docker 테스트 환경을 마련했습니다.

## 인증과 적용

CSAP 심사의 기술 대응을 맡았고 서비스는 K-PaaS 호환성 인증과 CSAP 인증을 획득했습니다. 디지털 집현전 수어 서비스에도 적용되었습니다. 인증은 서비스와 조직의 결과입니다. 여기에는 그 과정에서 제가 담당한 개발·인프라 업무를 적었습니다.

[공개 프로젝트 기록](https://github.com/buenhyden/buenhyden/blob/main/README.md)

[전체 프로젝트](/about/projects/) · [경력](/about/experiences/)
