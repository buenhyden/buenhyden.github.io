---
type: content/entry
status: active
locale: ko
slug: http-idempotency-and-retries
title: 타임아웃 뒤에 같은 요청을 다시 보내도 될까
description: HTTP 멱등성과 애플리케이션의 중복 처리 계약을 구분합니다.
date: "2026-10-23"
updated: "2026-12-30"
draft: false
topic: tech
profile: tech-spec
numberCode: TECH-05
cover: /images/content/http-idempotency-and-retries/cover.webp
content_kind: reference
content_subkind: concept-reference
techDomain: architecture
categories:
  - dev
tags:
  - http-protocol
  - api
toc: true
comments: true
url: /entries/http-idempotency-and-retries/
---

# 타임아웃 뒤에 같은 요청을 다시 보내도 될까

## Overview

서버가 응답하기 전에 연결이 끊겼다면 요청이 실패했다고 단정할 수 없다. 서버는 작업을 끝냈지만 클라이언트가 결과를 받지 못했을 수도 있다. 그래서 재시도 정책은 HTTP 메서드와 실제 업무 동작을 함께 봐야 한다.

## Reader Question and Scope

응답을 받지 못한 HTTP 요청을 다시 보내도 되는 조건은 무엇일까?

멱등한 효과와 응답의 차이, 애플리케이션 중복 처리 계약, 오류별 재시도 경계를 다룬다.

## Concepts and Connections

### 멱등성의 기준

RFC 9110에서 멱등성은 같은 요청을 여러 번 했을 때 서버에 의도한 효과가 한 번 수행한 것과 같다는 뜻이다. 응답 본문과 상태 코드가 매번 같아야 한다는 뜻은 아니다. PUT·DELETE와 안전한 메서드는 멱등한 것으로 정의되지만, 구현도 그 의미를 지켜야 한다.

예를 들어 특정 예약을 삭제하는 API를 생각해 보자. 첫 DELETE가 예약을 지우고 204를 반환한 뒤, 같은 요청에 404를 반환하도록 만들 수 있다. 두 응답은 달라도 ‘그 예약이 없는 상태’라는 의도한 효과는 같다. 이는 가능한 API 계약의 예시이며, DELETE의 응답이 반드시 이 순서여야 한다는 뜻은 아니다.

### POST에는 별도 계약이 필요하다

예약 생성 같은 요청을 다시 보내려면 같은 작업인지 식별하고 중복을 어떻게 처리할지 정해야 한다. 키를 언제까지 보관할지, 같은 키에 다른 내용이 오면 어떻게 할지, 처리 중 재요청에는 무엇을 돌려줄지까지 애플리케이션 계약에 포함된다. 메서드 이름만 바꿔서는 이 문제가 해결되지 않는다.

## Conditions and Limits

### 재시도하지 않을 오류도 정한다

일시적인 연결 실패와 입력·권한 오류는 다르게 처리해야 한다. 대기 시간, 시도 횟수, 전체 제한 시간을 정하고 클라이언트가 재시도해도 되는 조건을 문서로 남긴다.

## References

- [RFC 9110 · Idempotent Methods (§9.2.2)](https://httpwg.org/specs/rfc9110.html#idempotent.methods)
