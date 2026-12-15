---
title: "{{TITLE}}"
version: "0.1.0"
type: "common/readme"
status: "active"
owner: "{{OWNER}}"
updated: "2026-11-22"
adoption: "{{ADOPTION_BASIS}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Guide people through a directory. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns the directory's purpose, scope, structure and navigation. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 해당 경로의 목적 · 현행 내용과 소유자 · 읽기·사용 순서 · 관련 링크. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

<!-- 작성 규칙: README 본문은 한국어 `합니다` 체로 작성한다. 단계 아래 README에는 frontmatter 끝에 `layer`를 추가해 그 단계 디렉터리에서 숫자 접두를 뗀 값을 쓰고, `.agents/`, `docs/99.templates/`처럼 단계가 없는 경로에서는 쓰지 않는다. -->

#### Overview

{{OVERVIEW}}

#### Scope

{{SCOPE}}

#### Structure

<!-- 작성 규칙: 직접 자식 폴더와 문서만 나열하고 README 자신과 하위 구성원은 펼치지 않는다. -->

{{STRUCTURE}}

#### Usage

{{USAGE}}

#### Related Documents

{{RELATED_DOCUMENTS}}

## 적용과 확인

### 적용 방법

<!-- 작성 규칙: 실제 적용 순서와 소비자를 설명한다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 규칙: 성공·실패 조건과 실제 검증 근거를 기록한다. 문서 lifecycle과 실행·검증·인수를 구분한다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 규칙: 관계는 requires/designs/implements/verifies/operates/defines로 구분하고 실제 상대경로 링크와 관계 이유를 기록한다. 없으면 이유를 설명한다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 규칙: 외부 원문 링크와 사용 범위를 기록한다. 외부 근거가 없으면 그 이유를 설명한다. -->

{{EXTERNAL_SOURCES}}
