---
type: content/entry
status: active
locale: ko
slug: gitops-reconciliation
title: Git에 적은 상태와 클러스터가 어긋났을 때
description: 동기화·selfHeal·prune 설정이 각각 맡는 일과, 점진적 배포와 되돌리기에서 따로 확인할 것을 구분합니다.
date: "2026-12-29"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-09
cover: /images/content/gitops-reconciliation/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: infra
categories:
  - dev
tags:
  - gitops
  - kubernetes
toc: true
comments: true
url: /entries/gitops-reconciliation/
---

# Git에 적은 상태와 클러스터가 어긋났을 때

## Overview

매니페스트를 Git에 올렸다는 것만으로 클러스터가 그 상태를 유지하지는 않는다. 어떤 컨트롤러가 저장소의 어느 경로를 읽고, 어떤 권한과 설정으로 차이를 반영하는지 확인해야 한다.

## Reader Question and Scope

Git에 기록한 상태, 클러스터 동기화, 배포 승격은 어떻게 따로 확인할까?

reconciliation, selfHeal과 prune, 승격·중단 신호와 복구 경계를 구분한다.

## Concepts and Connections

### 동기화가 맡는 일

GitOps에서는 버전으로 관리하는 원하는 상태와 실제 상태를 계속 대조한다. Argo CD의 자동 동기화는 sync policy에서 켜야 하며, Git과 클러스터가 달라 애플리케이션이 OutOfSync일 때 작동한다. Git 커밋이 있다는 사실, 동기화가 성공했다는 사실, 사용자의 요청이 정상 처리된다는 사실은 각각 확인 대상이다. Argo CD의 동기화 상태는 Git과 클러스터가 일치하는지를 보여 줄 뿐이므로, 요청 처리는 서비스 지표로 따로 확인한다.

### selfHeal과 prune을 따로 본다

Argo CD는 기본적으로 라이브 클러스터에서 발생한 변경만을 이유로 자동 동기화하지 않는다. 이를 반영하려면 selfHeal 설정을 살펴야 한다. Git에서 빠진 리소스를 자동 삭제하는 prune도 별도 선택이다. 수동 변경을 되돌리는 설정과 리소스를 삭제하는 설정을 ‘자동 복구’ 한마디로 묶으면 의도하지 않은 동작을 놓칠 수 있다.

Git에는 `replicas: 3`이 적혀 있는데 누군가 `kubectl`로 5개까지 늘렸다고 해 보자. 자동 동기화만 켜 두었다면 Argo CD는 두 상태가 다르다고 표시하지만, 이 변경만을 이유로 되돌리지는 않는다. 다만 나중에 새 커밋이 자동 동기화되면 selfHeal 없이도 Git의 값이 다시 적용될 수 있다. selfHeal까지 켜면 새 커밋을 기다리지 않고 Git에 적힌 3개로 되돌린다. 어느 쪽이든 긴급 대응으로 손댄 변경을 유지하려면 Git에도 반영해야 한다. 반대로 매니페스트를 Git에서 지워도 prune을 켜지 않았다면 리소스는 클러스터에 남는다.

## Conditions and Limits

### 점진적 배포는 관측 조건이 필요하다

원하는 상태를 맞추는 것과 새 버전을 확대해도 되는지는 다른 판단이다. 오류율·지연·핵심 작업 성공률처럼 승격과 중단에 사용할 신호를 정해야 한다. Deployment 대신 Rollout 리소스를 쓰고 지표와 성공·실패 조건을 정의한 Analysis를 배포 전략에 연결하면, Argo Rollouts가 이런 지표를 측정해 성공이면 배포를 이어 가고, 실패면 중단하고, 어느 쪽도 아니면 일시 정지한다. 일시 정지한 배포를 계속할지 중단할지는 사람이 정한다. 배포를 중단해도 Git에는 새 버전이 그대로 적혀 있으므로 Git도 되돌려야 한다.

### 되돌리기는 Git에서 시작한다

자동 동기화가 켜진 애플리케이션에는 Argo CD의 롤백 기능을 쓸 수 없다. 이전 상태로 돌아가려면 Git의 변경을 되돌려 그 커밋이 동기화되게 하거나, 먼저 자동 동기화를 꺼야 한다. Git을 되돌려도 prune을 켜지 않았다면 되돌린 변경이 만든 리소스는 남으므로 따로 확인해 지운다. 자동 동기화를 끄고 롤백했다면, Git을 고치기 전에 자동 동기화를 다시 켰을 때 문제의 버전이 다시 배포될 수 있다.

자동 동기화가 실패하면 Argo CD는 기본적으로 다섯 번까지 다시 시도한다. 그래도 실패하면 같은 커밋과 파라미터로는 자동 동기화를 새로 시작하지 않는다. 그래서 동기화 실패를 알려 줄 알림도 필요하다.

Git revert는 매니페스트를 되돌릴 뿐, 이미 실행한 데이터베이스 마이그레이션이나 지워진 데이터를 되살리지 않는다. 데이터 변경이 있으면 복구 절차를 따로 준비한다. 이 글을 쓰면서 클러스터 동기화나 카나리 검증을 실행하지는 않았다.

## References

- [Argo CD · Automated Sync Policy](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/)
- [Argo Rollouts · Analysis](https://argoproj.github.io/argo-rollouts/features/analysis/)
- [Argo CD 3.6.7 · appcontroller.go](https://github.com/argoproj/argo-cd/blob/v3.6.7/controller/appcontroller.go#L2725)
