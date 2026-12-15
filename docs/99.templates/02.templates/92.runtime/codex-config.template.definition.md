---
title: "common/codex-config template definition"
version: "1.0.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/codex-config"
  layer: "template"
---

# common/codex-config template definition

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Configure the Codex runtime for this repository. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns Codex project settings. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 원래 형식과 실제 소비자 · 필수 native 필드·기능 · 공통 계약과의 대응 · 생성·파싱·실행 확인. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

원래 native 문법은 [codex-config.template.toml](./codex-config.template.toml)에 보존한다. 이 정의의 문서 메타데이터를 native 출력에 삽입하지 않는다.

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
