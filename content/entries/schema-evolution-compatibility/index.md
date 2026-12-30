---
type: content/entry
status: active
locale: ko
slug: schema-evolution-compatibility
title: 필드 하나를 바꿔도 소비자는 동시에 바뀌지 않는다
description: 스키마 호환성의 방향을 정리하고, 과거 데이터와 애플리케이션 의미를 따로 확인해야 하는 이유를 설명합니다.
date: "2026-12-25"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-08
cover: /images/content/schema-evolution-compatibility/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - data-engineering
  - event-streaming
toc: true
comments: true
url: /entries/schema-evolution-compatibility/
---

# 필드 하나를 바꿔도 소비자는 동시에 바뀌지 않는다

## Overview

이벤트를 만드는 서비스와 읽는 서비스는 같은 순간에 배포되지 않는다. 새 필드를 추가하거나 기존 필드의 뜻을 바꿀 때는 배포 순서와 이미 저장된 데이터를 함께 봐야 한다.

## Reader Question and Scope

생산자와 소비자가 함께 배포되지 않을 때 스키마 변경의 안전 범위는 어떻게 정할까?

호환성의 방향, 검사할 버전 집합, 형식과 업무 의미의 차이를 다룬다.

## Concepts and Connections

### 누구의 스키마가 새것인가

Confluent Schema Registry에서 backward 호환성은 새 스키마의 소비자가 이전 스키마로 쓴 데이터를 읽는 방향을 뜻한다. Forward는 이전 소비자가 새 데이터를 읽는 방향이고, full은 두 방향을 모두 보장한다. 실제 허용 변경은 Avro·Protobuf·JSON Schema 같은 형식과 설정에 따라 다르다.

방향에 따라 배포 순서도 달라진다. Backward만 보장하면 이전 소비자가 새 데이터를 읽는다는 보장이 없으므로, 소비자를 모두 올린 뒤에 생산자가 새 스키마로 쓰기 시작한다. Forward만 보장하면 생산자를 먼저 올린다. 이때는 새 소비자가 이전 데이터를 읽지 못할 수 있으므로, 남아 있는 이전 데이터가 새 소비자에게 가지 않게 한 다음 소비자를 올린다. Full이면 검사한 버전 범위 안에서 생산자와 소비자를 따로 올릴 수 있다.

### 바로 전 버전만 확인해도 되는가

Schema Registry의 기본 유형인 `BACKWARD`는 바로 전 버전과만 비교한다. `BACKWARD_TRANSITIVE`처럼 transitive가 붙은 유형은 등록된 모든 이전 버전과 비교한다.

Avro로 쓴 주문 이벤트에 `currency` 필드를 추가한다고 해 보자. 기본값을 함께 정하면 새 소비자는 이 필드가 없는 이전 이벤트를 기본값으로 읽는다. 기본값이 없으면 오류가 난다. 그런데 필드를 추가한 다음 버전에서 기본값을 빼면 바로 전 버전과의 검사는 통과한다. 바로 전 버전의 이벤트에는 `currency`가 이미 들어 있기 때문이다. 이 스키마로는 `currency`가 없던 첫 버전의 이벤트를 읽을 수 없다. `BACKWARD_TRANSITIVE`였다면 첫 버전과 비교할 때 이 변경이 거부된다.

과거 이벤트를 다시 읽거나 여러 버전의 소비자가 남아 있다면 바로 전 버전만 확인해서는 부족하다. 어떤 버전까지 읽어야 하는지 정하고, 그 범위를 검사하는 유형을 고른다.

## Conditions and Limits

### 형식이 같아도 뜻이 달라질 수 있다

같은 숫자 필드를 원에서 천 원 단위로 바꾸면 타입 검사는 통과해도 해석이 달라진다. 스키마 검사와 별도로 애플리케이션의 의미·배포 순서·재처리 계획을 확인해야 하는 이유다. 위 단위 변경은 가정한 예시이며 실제 파이프라인 장애 기록은 아니다.

단위를 꼭 바꿔야 한다면 기존 필드의 뜻을 바꾸는 대신 단위를 이름에 드러낸 새 필드를 추가하는 방법이 있다. 생산자가 한동안 두 필드를 함께 쓰고, 기존 필드를 지우기 전에는 두 가지를 확인한다. 소비자가 모두 새 필드로 옮겼는지, 그리고 기존 필드만 있는 이전 이벤트를 다시 읽을 일이 없는지다. 보존 기간이 지났거나 새 형태로 옮긴 이벤트라면 다시 읽을 일이 없다. 필드를 지울 때도 호환성 검사와 배포 순서를 다시 확인한다.

## References

- [Confluent · Schema Evolution and Compatibility](https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html)
- [Apache Avro · Schema Resolution](https://avro.apache.org/docs/1.12.0/specification/#schema-resolution)
