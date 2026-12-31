---
title: "{{TITLE}}"
version: "0.1.0"
type: "common/service-readme"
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

<!-- 작성 안내: 코드나 실행 폴더 하나의 역할, 인터페이스, 개발과 운영을 설명합니다. 실제 독자와 이 문서로 수행할 일을 설명합니다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 안내: 서비스 폴더의 입구와, 그것을 운영하는 검사와 런북을 소유합니다. 적용 대상과 제외 범위를 설명합니다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 안내: 필요한 입력, 권한, 선행 조건을 기록합니다. 해당 없으면 이유를 설명합니다. 실제 실행 환경, 도구와 지원 범위, 쓸 수 있는 경로, 읽지 않는 비밀과 필요한 승인을 적습니다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 안내: 현행 내용과 소유자. 아래 역할별 본문의 의미와 표 계약을 보존합니다. -->

<!-- 작성 안내: README 본문은 한국어 `합니다` 체로 작성합니다. -->

#### Service

##### Interfaces

<!-- 작성 안내: 입력과 출력, 제공하는 명령이나 API, 의존하는 서비스를 적습니다. 직접 자식 폴더와 파일도 여기에 나열합니다. 외부 경계가 있으면 `Interface | Producer | Consumer | Contract | Failure` 표에 한 행씩 적습니다. -->

{{INPUTS_AND_OUTPUTS}}

#### Failure Handling

<!-- 작성 안내: 이 폴더를 운영하는 현재 Runbook과 복구 절차를 연결하고, 관측할 신호, 중단 조건과 운영 담당을 적습니다. -->

{{FAILURE_HANDLING}}

## 적용과 확인

### 적용 방법

<!-- 작성 안내: 실제 적용 순서와 소비자를 설명합니다. 이곳에서 수정·생성·개발하는 절차를 적습니다. -->

{{APPLICATION_METHOD}}

### 확인 기준

<!-- 작성 안내: 성공·실패 조건과 실제 검증 근거를 기록합니다. 문서 lifecycle과 실행·검증·인수를 구분합니다. 검증 명령, 입력과 기대 결과를 적습니다. -->

{{VERIFICATION_CRITERIA}}

## 관계와 출처

### 관련 문서

<!-- 작성 안내: 관계는 requires/designs/implements/verifies/operates/defines로 구분하고 실제 상대경로 링크와 관계 이유를 기록합니다. 없으면 이유를 설명합니다. -->

{{RELATED_DOCUMENTS}}

### 외부 근거

<!-- 작성 안내: 외부 원문 링크와 사용 범위를 기록합니다. 외부 근거가 없으면 그 이유를 설명합니다. -->

{{EXTERNAL_SOURCES}}
