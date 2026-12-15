---
title: "{{TITLE}}"
version: "0.1.0"
type: "governance/prompt-contract"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# {{TITLE}}

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Define a reusable prompt's input, output and validation contract. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns one prompt's contract. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 실행 목표와 범위 · 확인된 입력·의존 설계 · 무엇을 어떻게 구현할지 · 검증·완료·정리·다음 단계. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Overview

<!-- 작성 규칙: State the prompt's full content. A revised prompt replaces
     its predecessor whole; it never lists only the changes to an earlier one. -->

{{OVERVIEW}}

#### Invocation

{{INVOCATION}}

#### Inputs

{{INPUTS}}

#### Output Contract

{{OUTPUT_CONTRACT}}

#### Validation

{{VALIDATION}}

#### Retirement

<!-- 작성 규칙: Optional. State the condition that retires this contract;
     delete the section when none applies. -->

{{RETIREMENT}}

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
