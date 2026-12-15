---
type: content/about
status: active
comments: false
date: '2026-05-03T12:20:06.180Z'
description: 백엔드, 플랫폼, DevOps 경험과 현재 집중하고 있는 기술 학습 방향을 소개합니다.
draft: false
title: About Me
toc: false
url: /about/
---


## Backend, Platform & DevOps Engineer

Python과 Node.js 기반으로 백엔드 시스템과 플랫폼 인프라를 구축해 왔습니다.
공공 B2G/B2B SaaS 서비스, 실시간 고가용성 알림 파이프라인, 멀티 클라우드 SRE 모니터링까지 — Azure, NCP(Naver Cloud Platform), On-Premise가 결합된 환경을 직접 설계하고 운영해 왔습니다.

초기에는 서비스 기능 완성이 우선이었으나, 운영 규모가 커지면서 "시스템에 장애가 생겼을 때 얼마나 빠르게 복구되는가"가 서비스 지속성의 핵심 과제임을 체감했습니다. 이후에는 고가용성(HA) 설계, Observability 확보, 장애 대응 자동화 체계 수립에 집중해 왔습니다.

NCP DevTools와 GitHub Actions 기반 CI/CD, Prometheus/Grafana/Alertmanager 모니터링 스택, OpenSearch 검색 엔진, Redis 캐시, Celery 비동기 큐, 대용량 ETL 파이프라인을 구축하며 가용성과 처리 성능을 함께 관리해 왔습니다.

공공 SaaS의 NCP 기반 MSA 전환 프로젝트를 총괄하며 CSAP, K-PaaS, 국가보안인증 요구사항을 아키텍처 수준에서 충족했습니다. 또한 알림 파이프라인 구조를 개선해 처리 오류율을 75% 낮추는 동시에 5배의 트래픽 확장을 수용했고, 모니터링 표준화를 통해 평균 복구 시간(MTTR)을 30% 단축했습니다.

지금은 그동안 쌓은 백엔드 및 인프라 엔지니어링 역량을 바탕으로 Data Engineering, AI/LLMOps, IaC 영역까지 기술 범위를 넓혀 가고 있습니다.

## 요즘 집중하고 있는 것들

실무에서 쓰는 기술은 더 깊게 다지고, 새로운 영역은 체계적으로 익히고 있습니다.

**DevOps & GitOps**

| 주제                                  | 목표                             |
| :------------------------------------ | :------------------------------- |
| ArgoCD + Helm GitOps 워크플로우       | Canary/Blue-Green 배포 직접 구현 |
| Terraform으로 NCP/Azure 인프라 코드화 | 멀티 클라우드 IaC 패턴 정립      |
| GitHub Actions / NCP DevTools 고도화  | 테스트 → 빌드 → 배포 완전 자동화 |
| Kubernetes Operator 패턴              | CRD 기반 커스텀 리소스 운영      |

**Data Engineering**

| 주제                           | 목표                                        |
| :----------------------------- | :------------------------------------------ |
| Apache Kafka + Schema Registry | 이벤트 중심 아키텍처(EDA) 직접 구현         |
| Apache Airflow ETL 파이프라인  | DAG 기반 스케줄링 및 데이터 워크플로우 설계 |
| Polars/Pandas 데이터 변환      | 고성능 데이터 처리 및 분석 자동화           |
| dbt (Data Build Tool)          | 변환 계층 코드화 및 테스트                  |

**Backend 심화**

| 주제                              | 목표                                |
| :-------------------------------- | :---------------------------------- |
| Go & Java/Spring Boot             | Python/Node 너머로 백엔드 역량 확장 |
| gRPC + Protocol Buffers           | 서비스 간 고성능 통신 패턴 실험     |
| 비동기 처리 (Celery, Redis Queue) | 성능 한계치 테스트 및 최적화        |
| Clean Architecture / DDD          | 도메인 중심 설계 원칙 적용          |

**Infrastructure & DB**

| 주제                                     | 목표                                      |
| :--------------------------------------- | :---------------------------------------- |
| PostgreSQL HA (Patroni/pg_auto_failover) | 실전 Failover 검증                        |
| Redis Cluster 모드                       | 장애 시나리오별 복구 전략 수립            |
| MinIO + Harbor                           | Private Registry/Object Storage 자체 구축 |
| InfluxDB / TimeSeries DB                 | 시계열 데이터 관리 및 쿼리 최적화         |

**Observability**

| 주제                        | 목표                                    |
| :-------------------------- | :-------------------------------------- |
| OpenTelemetry 분산 추적     | Distributed Tracing 표준 도입           |
| Loki + Tempo + Alloy 스택   | 로그/트레이스 연계 분석 파이프라인 구축 |
| SLO/SLI 정의 & Error Budget | 장애 대응 체계 정량화                   |
| eBPF 기반 관찰              | 커널 레벨 성능 가시성 확보              |

**Frontend (풀스택 확장)**

| 주제                            | 목표                             |
| :------------------------------ | :------------------------------- |
| Next.js App Router + TypeScript | 실제 서비스 수준 UI 구현         |
| React Query + Zustand           | 서버 상태 관리 패턴 학습         |
| API Contract 설계               | UX 관점에서 백엔드 API 설계 훈련 |

**AI / ML & LLMOps**

| 주제                           | 목표                                 |
| :----------------------------- | :----------------------------------- |
| Ollama + LangChain + LangGraph | 로컬 AI 에이전트 구축                |
| MCP (Model Context Protocol)   | 도구 통합 및 에이전트 오케스트레이션 |
| PyTorch / Hugging Face         | 파인튜닝 실험 및 모델 서빙 기초      |
| MLflow / Weights & Biases      | 실험 추적 및 모델 관리 (MLOps)       |

---
