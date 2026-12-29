---
type: content/project
status: active
locale: ko
slug: accessibility-translation-saas
legacySlug: project-2
title: "공공 접근성 번역 서비스"
description: "공공 SaaS의 API부터 Kubernetes 배포·보안 인증 대응까지 맡았습니다."
date: "2026-10-23T09:00:00+09:00"
updated: "2026-12-29T09:00:00+09:00"
draft: false
domain: "Infra & Platform"
period: "2023.04–2024.09"
year: "2024"
role: "API 설계·NCP Kubernetes 배포 리드·DevOps·기관별 적용(FDE)"
featuredRank: 1
stack:
  - "Python"
  - "Flask"
  - "Node.js"
  - "Express.js"
  - "MySQL"
  - "Redis"
  - "NCP"
  - "Kubernetes"
  - "Docker"
  - "Nginx"
relatedSkills:
  - infra-and-platform
  - backend-and-database
  - observability
relatedEntries: []
relatedExperiences:
  - accessibility-services-company
toc: false
comments: false
weight: 2
url: /projects/accessibility-translation-saas/
---

문장을 이용자에게 맞는 접근성 콘텐츠로 바꿔 제공하는 공공 서비스입니다. 2023년 4월부터 2024년 9월까지 이 서비스의 백엔드와 플랫폼을 개발했습니다. 콘텐츠·사용자·서비스 관리 API, 콘텐츠 데이터 전송 서버와 Swagger 문서가 담당 범위였습니다. 기관별로 테넌시와 접속 정책을 나누고, 외부 호출 실패가 번지지 않도록 시간 제한과 서킷 브레이커를 구현했습니다.

## 배포 환경

NCP VPC와 NKS를 중심으로 서비스를 구성했습니다. CPU·메모리를 기준으로 하는 HPA, 동시 중단을 제한하는 PDB, 파드 분산 배치를 다루고 API 게이트웨이의 인증·요청 제한·쿼터를 연동했습니다. SourceCommit·SourceBuild·SourceDeploy로 승인 단계를 둔 배포를 자동화하고 카나리·블루그린 배포와 롤백 절차를 적용했습니다. 캐시에는 Redis를 썼고, 백업 체계를 표준화했으며 k6로 성능 기준을 검증했습니다. 사내에는 Harbor·Minikube·Docker 테스트 환경을 마련했습니다.

## 보안 인증

공공 클라우드 보안 인증 심사의 기술 대응을 맡았고 서비스는 인증을 획득했습니다. 인증은 서비스와 조직의 결과입니다. 여기에는 그 과정에서 제가 담당한 개발·인프라 업무를 적었습니다.

[전체 프로젝트](/projects/) · [경력](/about/experiences/)
