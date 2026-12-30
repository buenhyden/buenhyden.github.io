---
type: content/entry
status: active
locale: ko
slug: sli-slo-and-error-budgets
title: 99.9%라는 목표 앞에 먼저 정할 것
description: 성공 조건·유효 요청·측정 창을 정한 뒤 오류 예산을 계산합니다.
date: "2026-12-29"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-10
cover: /images/content/sli-slo-and-error-budgets/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: infra
categories:
  - dev
tags:
  - sli
  - slo
  - error-budgets
toc: true
comments: true
url: /entries/sli-slo-and-error-budgets/
---

# 99.9%라는 목표 앞에 먼저 정할 것

## Overview

가용성 목표를 99.9%로 정했다면 무엇의 99.9%인지부터 설명할 수 있어야 한다. 서버가 켜져 있는 시간인지, 요청이 성공한 비율인지에 따라 같은 숫자의 의미가 달라진다.

## Reader Question and Scope

99.9% 목표의 성공 조건·분모·오류 예산 사용 정책은 어떻게 연결할까?

사용자 과업의 성공, 요청 기반과 시간 기반 계산, 오류 예산(목표 안에서 허용하는 실패량) 소진 시 판단을 구분한다.

## Concepts and Connections

### 사용자가 완료해야 할 작업

주문 조회라면 정상 응답만이 아니라 필요한 데이터를 제한 시간 안에 돌려줬는지가 성공 조건이 될 수 있다. 어떤 요청을 분모에 넣고 어떤 상태를 실패로 셀지 적는다. 외부 서비스가 원인이라는 이유만으로 사용자가 겪은 실패를 자동 제외하지 않는다.

### 분모를 유지한 계산

요청 기반 서비스 수준 목표(Service Level Objective, SLO)가 99.9%이고 유효 요청이 100만 건이면, 단순 비율 계산의 허용 실패 건수는 1,000건이다. 시간 기반 SLO라면 같은 기간의 관측 시간을 분모로 써야 한다. 4주 창의 99.9%라면 40,320분 중 약 40분이 예산이고, 어떤 1분을 실패로 볼지도 먼저 정해야 한다. 요청 기반 예산을 곧바로 ‘월 몇 분 장애’로 바꾸면 트래픽 차이를 놓친다.

이 예산이 1,000건일 때 10분 동안 모든 요청이 실패했다고 해 보자. 분당 100건이 들어오는 시간대라면 예산을 모두 쓴다. 분당 2건이 들어오는 새벽이라면 20건, 곧 예산의 2%만 쓴다. 시간으로 재면 둘 다 똑같은 10분 장애다. 이 숫자는 계산을 보이려고 가정한 값이다.

### 언제부터 언제까지 셀 것인가

예산은 측정 창을 정해야 계산할 수 있다. 앞의 100만 건도 4주처럼 정해 둔 기간에 들어온 요청 수다. 최근 4주를 계속 따라가는 이동 창(rolling window)에서는 월말에 난 큰 장애가 다음 달 1일에 사라지지 않는다. 주 단위로 창을 잡으면 포함되는 주말 수도 늘 같다. 달력의 월을 창으로 쓰면 매달 1일에 예산이 새로 시작된다.

## Conditions and Limits

### 예산이 바닥나면 무엇을 할 것인가

서비스 수준 지표(Service Level Indicator, SLI)는 측정값, SLO는 목표, 오류 예산은 목표 안에서 허용하는 실패량을 나타낸다. 예산 소진 시 배포와 신뢰성 작업의 우선순위를 어떻게 바꿀지는 팀이 합의할 정책이다. 긴급 수정의 예외와, 측정이 빠진 구간을 성공·실패·제외 중 무엇으로 셀지도 정해야 한다.

Google SRE Workbook의 예시 정책은 지난 4주의 예산을 넘기면 서비스가 다시 SLO를 만족할 때까지 변경과 배포를 멈춘다. 최우선(P0) 문제와 보안 수정 등은 예외로 둔다. 이 규칙을 그대로 따를 필요는 없다. 다만 무엇을 멈추고, 무엇을 예외로 두고, 언제 다시 시작할지는 예산이 바닥나기 전에 적어 두어야 한다.

## References

- [Google SRE Workbook · Implementing SLOs](https://sre.google/workbook/implementing-slos/)
- [Google SRE Workbook · Example Error Budget Policy](https://sre.google/workbook/error-budget-policy/)
