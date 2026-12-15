---
is_example: true
type: content/til
status: active
title: "TIL: 트랜잭션 격리 수준 확인하기"
description: 가상의 데이터베이스에서 현재 트랜잭션 격리 수준을 확인하는 방법을 정리한 TIL 예시입니다.
date: "2026-09-30 12:00:00"
draft: true
content_kind: tutorial
content_subkind: how-to
categories:
  - dev
tags:
  - databases
  - transaction
toc: true
comments: true
url: /til/2026/09/tutorial-how-to/
---

# TIL: 트랜잭션 격리 수준 확인하기

> [!IMPORTANT]
> 이 문서는 **예제(Example) 파일**입니다. 실제 데이터가 아니며, 워크스페이스의 템플릿과 구조를 설명하기 위해 작성되었습니다.

## Problem

가상의 서비스에서 같은 행을 두 번 읽을 때 값이 달라지는 문제가 있었습니다.

## Procedure

세션에서 현재 격리 수준을 조회하는 명령을 실행합니다.

## Verification

두 세션을 열어 같은 행을 수정하고 읽어 결과를 비교합니다.

## Troubleshooting

설정이 세션마다 다르면 연결 풀 기본값을 먼저 확인합니다.
