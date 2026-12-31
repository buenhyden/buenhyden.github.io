---
title: "Issue Form: template-feedback"
version: "0.1.3"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
skill: "template-feedback"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval of the template-feedback Skill (2026-12-31)"
---

# Issue Form: template-feedback

## 문서 개요

### 목적과 독자

템플릿의 저장소에 이슈를 쓰는 세션이 복사해 채웁니다.

### 책임과 적용 범위

이슈의 모양만 정합니다. 무엇을 등록할지는 [SKILL.md](../SKILL.md)가 정합니다.

## 내용 계약

### 입력과 전제

최신 배포본에서 확인했고 같은 이슈가 없는 원인 하나가 있어야 합니다.

### 본문과 규칙

#### When To Read This

[SKILL.md](../SKILL.md)의 4단계에서 읽습니다.

##### 양식

제목은 `[TEMPLATE] <무엇이 잘못되는지 한 문장>`입니다. 본문은 다음과 같습니다.

```markdown
## 문제

<누가 무엇을 할 때 무엇이 잘못되는지. 원인 하나만>

## 근거

<확인한 판과 날짜, 재현한 방법과 결과. 실행한 것과 읽기만 한 것을 나눠 적음. 이 저장소가 고친 방법이 있으면 배운 것>

## 제안

- <바꿀 것. 작은 방법이 있으면 그것부터>
- <이 문제를 미리 잡았을 검사>

## 확인하지 않은 것

- <시험하지 않은 환경이나 경우>
```

## 적용과 확인

### 적용 방법

네 제목을 모두 채웁니다. 확인하지 않은 것이 없으면 없다고 적습니다.

### 확인 기준

[SKILL.md](../SKILL.md)가 빼라고 한 내용이 없고, 근거를 다른 사람이 다시 해 볼 수
있어야 합니다.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [이슈의 보기](../examples/issue.md)

### 외부 근거

외부 자료를 따르지 않습니다.
