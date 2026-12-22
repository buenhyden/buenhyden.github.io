---
title: "common/antigravity-agent template definition"
version: "1.0.0"
kind: "native-asset"
owner: "doc-governor"
lifecycle: "draft"
scope:
  subject: "common/antigravity-agent"
  layer: "template"
---

# common/antigravity-agent template definition

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Expose a shared role to Antigravity as a workspace subagent. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns Antigravity agent frontmatter and the pointer to the shared role. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 원래 형식과 실제 소비자 · 필수 native 필드·기능 · 공통 계약과의 대응 · 생성·파싱·실행 확인. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

<!-- 읽기 전용 Role은 생성기가 tools를 read_file 하나로 제한한다. 쓰기 Role은 read_file·write_file·edit_file·run_command만 둔다. Antigravity는 잘못된 도구 이름에서 subagent가 멈출 수 있어 문서화된 이름만 쓴다. model 칸은 등급(inherit·flash·pro)만 받으므로 레지스트리의 실제 모델 ID는 본문에 적는다. 식별자는 다른 공급자와 같은 artifact_id 키에 두며 실제 loader 허용 여부는 native 관측으로 확인한다. -->

```native-payload
---
name: "{{ROLE_NAME}}"
description: "{{DESCRIPTION}}"
model: "{{MODEL_TIER}}"
subagent: true
mainAgent: false
commandExecutionPolicy: sandbox
tools: ["__TOOLS__"]
artifact_id: "{{ARTIFACT_ID}}"
---

# Antigravity Agent — {{HEADING_ROLE_NAME}}

Read `{{SHARED_IMPORT}}` from the repository root.
Read `{{SCOPE_IMPORT}}` from the repository root before acting.

Assigned model: `{{MODEL_ID}}`. The `model` field above accepts only a tier. An
`inherit` Role runs on the assigned model when the session starts with
`agy --model` and this ID; a `flash` Role runs on the model the provider maps to
that tier.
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
