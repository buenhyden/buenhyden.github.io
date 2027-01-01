---
title: "{{TITLE}}"
version: "0.1.0"
type: "governance/workspace-environment-spec"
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

<!-- 작성 안내: 워크스페이스의 지원 환경과 실행 경계를 명세합니다. 실제 독자와 이 문서로 수행하는 작업을 명시합니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: OS·툴체인 매트릭스, AI Agent 샌드박스, 러너 및 시크릿 경계를 소유합니다. 적용 범위와 제외 범위를 함께 명시합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한 출처, 선행 조건을 기록합니다. 해당 사항이 없으면 그 이유를 밝힙니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 대상과 규칙, 강제 소유자, 예외 및 결정권자, 변경·검토 조건을 작성합니다. 아래 역할 절의 의미와 표 계약을 유지합니다. -->

#### 지원 OS 및 툴체인 매트릭스

{{BODY_01}}

#### AI Agent 샌드박스 및 권한 경계

{{BODY_02}}

#### 러너 및 시크릿 경계

{{BODY_03}}

#### 미지원·미관측 경계

{{BODY_04}}

## 적용과 확인

### 적용 방법

<!-- 작성 안내: 적용 순서와 이 문서를 소비하는 주체를 설명합니다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 안내: 성공·실패 조건과 검사 증거를 기록합니다. 문서 수명주기와 실행·검증·인수를 구분합니다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 안내: 각 관계를 `requires`, `designs`, `implements`, `verifies`, `operates`, `defines`로 표시하고 상대 링크와 이유를 적습니다. 없으면 그 이유를 밝힙니다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 안내: 외부 출처 링크와 활용 목적을 적습니다. 외부 근거가 없으면 그 이유를 밝힙니다. -->

{{EXTERNAL_SOURCES}}
