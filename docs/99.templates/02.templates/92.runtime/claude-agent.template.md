---
title: "common/claude-agent template definition"
version: "1.1.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/claude-agent"
  layer: "template"
---

# common/claude-agent template definition

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Expose a shared role to Claude Code. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns Claude frontmatter and the import of the shared role. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 원래 형식과 실제 소비자 · 필수 native 필드·기능 · 공통 계약과의 대응 · 생성·파싱·실행 확인. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

<!-- 읽기 전용 Role은 공급자 생성기가 tools: Read, Glob, Grep와 쓰기·셸·위임 거절을 삽입한다. tools는 이 네이티브 프로필의 선택 필드이며 모든 Role에 정적으로 적용하지 않는다. Hook·프로세스 격리는 별도 환경 경계다. -->

```native-payload
---
name: "{{ROLE_NAME}}"
description: "{{DESCRIPTION}}"
model: "{{MODEL}}"
effort: "{{EFFORT}}"
artifact_id: "{{ARTIFACT_ID}}"
---

# Claude Agent — {{HEADING_ROLE_NAME}}

Read `{{SHARED_IMPORT}}` from the repository root.
Read `{{SCOPE_IMPORT}}` from the repository root before acting.
```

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
