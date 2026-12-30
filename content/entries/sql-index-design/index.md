---
type: content/entry
status: active
locale: ko
slug: sql-index-design
title: 인덱스 순서를 정하기 전에 쿼리부터 본다
description: 동등 조건·정렬·반환 행과 쓰기 비용을 함께 보고 인덱스 후보를 비교합니다.
date: "2026-12-24"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-06
cover: /images/content/sql-index-design/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - sql
  - optimization
toc: true
comments: true
url: /entries/sql-index-design/
---

# 인덱스 순서를 정하기 전에 쿼리부터 본다

## Overview

‘선택도가 높은 컬럼을 앞에 둔다’는 말만으로 복합 인덱스 순서를 정하기는 어렵다. 같은 테이블도 어떤 조건으로 조회하고 어떻게 정렬하며 몇 행을 가져오는지에 따라 필요한 인덱스가 달라진다.

## Reader Question and Scope

특정 SQL 조회의 인덱스 후보를 읽기 효과와 쓰기 비용으로 어떻게 비교할까?

조회 조건과 정렬, 실행 계획, 데이터 분포와 인덱스 유지 비용을 다룬다.

## Concepts and Connections

### 조회 한 건을 구체적으로 적는다

사용자별 대기 주문을 최신순으로 10건 가져오는 경우를 생각해 보자. user_id와 status에는 동등 조건이 있고, created_at에는 정렬 요구가 있다. 이 조건을 함께 적어야 `(user_id, status, created_at)` 같은 후보를 비교할 수 있다. B-tree 인덱스라면 동등 조건이 있는 user_id와 status를 앞에 두어 읽을 범위를 좁히고, 그 범위를 created_at의 뒤에서부터 읽어 별도 정렬 없이 최신 10건을 가져올 수 있다. 오름차순으로 저장한 B-tree도 역방향으로 읽을 수 있기 때문이다. 컬럼의 고유값 비율만으로 조건에 걸리는 행의 비율을 대신하지 않는다.

### 계획에서 읽은 양을 확인한다

PostgreSQL에서는 실행 계획으로 인덱스 조건과 나중에 적용되는 필터, 예상 행과 실제 행의 차이, 정렬 단계를 확인한다. 인덱스가 선택됐다는 사실보다 얼마나 많은 후보를 읽고 버렸는지가 중요하다. 실제 행은 `EXPLAIN ANALYZE`로 확인하는데, 이때 쿼리가 실제 실행되므로 쓰기 문장과 운영 환경에서는 실행 영향을 먼저 확인해야 한다.

## Conditions and Limits

### 읽기 이득과 유지 비용을 같이 남긴다

테이블이 작거나 많은 행을 반환하면 순차 스캔이 합리적일 수 있다. 인덱스를 추가하면 저장 공간과 쓰기 시 유지 비용도 생긴다. 후보 선택은 실제 데이터 분포와 쿼리 계획을 비교한 뒤에 한다. 이 글의 주문 조회는 설계 예시이며 속도 개선 수치는 측정하지 않았다.

## References

- [PostgreSQL 18 · Introduction to Indexes](https://www.postgresql.org/docs/18/indexes-intro.html)
- [PostgreSQL 18 · Multicolumn Indexes](https://www.postgresql.org/docs/18/indexes-multicolumn.html)
- [PostgreSQL 18 · Indexes and ORDER BY](https://www.postgresql.org/docs/18/indexes-ordering.html)
- [PostgreSQL 18 · Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)
