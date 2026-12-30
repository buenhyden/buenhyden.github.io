---
type: content/entry
status: active
locale: ko
slug: transaction-boundaries
title: 트랜잭션은 어디까지 묶어야 할까
description: 함께 성공해야 하는 변경과 데이터베이스 밖의 부수효과를 구분합니다.
date: "2026-12-25"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-07
cover: /images/content/transaction-boundaries/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - databases
  - concurrency
toc: true
comments: true
url: /entries/transaction-boundaries/
---

# 트랜잭션은 어디까지 묶어야 할까

## Overview

재고를 줄인 뒤 예약 기록을 남긴다고 해 보자. 둘 중 하나만 저장되면 예약 내역과 재고가 맞지 않는다. 트랜잭션 경계는 이런 업무 규칙을 기준으로 정해야 한다. 한 함수 안에 있다는 이유로 묶거나, API 호출 한 번을 무조건 하나의 트랜잭션으로 보는 것은 좋은 기준이 아니다.

## Reader Question and Scope

함께 성공해야 하는 데이터 변경과 데이터베이스 밖의 효과는 어디에서 나눌까?

업무 불변식, 원자성과 동시 실행, 외부 알림의 실패·재시도 경계를 다룬다.

## Concepts and Connections

### 먼저 지켜야 할 상태를 적는다

이 예시의 규칙은 ‘예약이 확정되면 해당 수량만큼 재고도 반영되어야 한다’다. 두 변경이 같은 데이터베이스에 있다면 하나의 트랜잭션에서 처리하고, 중간 실패가 호출자에게 전파되어 롤백되는지 확인할 수 있다. ORM을 쓸 때는 트랜잭션 안에서 예외를 잡고 성공처럼 반환하지 않는지도 살펴야 한다. 트랜잭션 관리자가 실패를 모르면 앞의 변경만 커밋할 수 있다.

### 원자성과 동시 실행은 다른 질문이다

두 변경을 묶어도 동시에 들어온 예약이 같은 재고를 읽을 수 있다. PostgreSQL의 기본 격리 수준인 Read Committed에서 읽은 값으로 새 재고를 계산해 저장하면 한쪽의 차감이 사라질 수 있다. 이 예시라면 `UPDATE ... SET stock = stock - :qty WHERE id = :id AND stock >= :qty`처럼 확인과 차감을 한 문장에 담고, 갱신된 행이 없으면 예약을 만들지 않는 방법이 있다. 잠금과 제약 조건도 이 문제를 다루는 수단이다.

격리 수준을 올릴 수도 있다. PostgreSQL의 Repeatable Read는 트랜잭션이 시작된 뒤 다른 트랜잭션이 바꿔 커밋한 행을 갱신하려 하면 오류를 낸다. Serializable은 여기에 더해, 트랜잭션을 하나씩 차례로 실행해서는 나올 수 없는 결과가 생길 상황도 오류로 막는다. 이런 직렬화 오류(SQLSTATE 40001)가 나면 읽기를 포함해 트랜잭션 전체를 다시 실행한다. 그래야 먼저 커밋된 변경을 반영한 값으로 다시 판단할 수 있다.

## Conditions and Limits

### 알림 발송까지 롤백되지는 않는다

데이터베이스 커밋과 외부 알림 전송은 같은 원자적 작업이 아니다. 알림을 먼저 보내고 커밋하면, 커밋이 실패했을 때 없는 예약의 알림이 나간다. 커밋한 뒤 보내면, 그 사이에 프로세스가 멈추거나 발송이 실패했을 때 예약은 있는데 알림이 빠진다.

알림이 빠지면 안 된다면, 보낼 알림을 예약과 같은 트랜잭션에서 테이블에 기록하고 커밋 뒤에 별도 작업이 읽어 보내는 Transactional Outbox 방식이 있다. 이때도 같은 알림이 두 번 나갈 수 있으므로 중복을 걸러내거나 견딜 수 있게 설계해야 한다.

## References

- [PostgreSQL 18 · Transactions](https://www.postgresql.org/docs/18/tutorial-transactions.html)
- [PostgreSQL 18 · Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)
- [Spring Framework · Rolling Back a Declarative Transaction](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)
- [Microservices.io · Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)
