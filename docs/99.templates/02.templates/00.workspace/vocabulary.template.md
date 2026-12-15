---
title: "Repository Vocabulary"
version: "0.1.0"
type: "governance/vocabulary"
status: "draft"
owner: "{{OWNER}}"
updated: "2026-11-22"
artifact_id: "{{ARTIFACT_ID}}"
scope:
  subject: "{{SCOPE_SUBJECT}}"
  layer: "{{SCOPE_LAYER}}"
---

# Repository Vocabulary

## 문서 개요

### 목적과 독자

<!-- 작성 규칙: Define the shared terms every policy uses. 실제 독자와 이 문서로 수행할 일을 설명한다. -->

{{PURPOSE_AND_READERS}}

### 책임과 적용 범위

<!-- 작성 규칙: Owns term meanings and names each term's Policy Owner. 적용 대상과 제외 범위를 설명한다. -->

{{RESPONSIBILITY_AND_SCOPE}}

## 내용 계약

### 입력과 전제

<!-- 작성 규칙: 필요한 입력, 권한, 선행 조건을 기록한다. 해당 없으면 이유를 설명한다. -->

{{INPUTS_AND_PRECONDITIONS}}

### 본문과 규칙

<!-- 작성 규칙: 용어 · 적용 범위 · 정의와 독자 · 정본 소유자·관련 규칙. 아래 역할별 본문의 의미와 표 계약을 보존한다. -->

#### Purpose

{{PURPOSE}}

#### Scope

{{SCOPE}}

#### Normative Language

{{NORMATIVE_LANGUAGE}}

#### Repository Vocabulary

<!-- 공통 glossary는 아래 Term ID 표를 소유한다. 로컬 glossary는 이 표를 복제하지 않고 .agents/knowledge/glossary.md를 연결한다. -->

| Term ID     | Term     | Korean     | Definition     | Not to Confuse     | Policy Owner          | Contract Version     |
| :---------- | :------- | :--------- | :------------- | :----------------- | :-------------------- | :------------------- |
| {{TERM_ID}} | {{TERM}} | {{KOREAN}} | {{DEFINITION}} | {{NOT_TO_CONFUSE}} | {{POLICY_OWNER_PATH}} | {{CONTRACT_VERSION}} |

#### Local Extensions

<!-- 공통 실행 확장은 아래 세 열을 사용한다. 워크스페이스 용어는 Term | Scope | Meaning | Owner 네 열로 적용 범위를 명시하고 공통 동음어는 공통 의미를 연결한다. -->

| Term           | Meaning here      | Owner                |
| :------------- | :---------------- | :------------------- |
| {{LOCAL_TERM}} | {{LOCAL_MEANING}} | {{LOCAL_OWNER_PATH}} |

#### Maintenance

{{MAINTENANCE}}

#### References

{{REFERENCES}}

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
