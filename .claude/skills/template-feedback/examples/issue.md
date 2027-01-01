---
title: "Issue Example: template-feedback"
version: "0.1.2"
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

# Issue Example: template-feedback

## 문서 개요

### 목적과 독자

이슈를 처음 쓰는 세션이 얼마나 자세히 적을지 가늠할 때 봅니다.

### 책임과 적용 범위

지어낸 보기 하나입니다. 실제 템플릿의 문제나 이슈가 아닙니다.

## 내용 계약

### 입력과 전제

[양식](../assets/issue.md)을 먼저 읽습니다.

### 본문과 규칙

#### When To Read This

[양식](../assets/issue.md)만으로 쓰기 어려울 때 읽습니다.

##### 보기

제목: `[TEMPLATE] 링크 검사가 이름에 공백이 있는 파일을 건너뜀`

```markdown
## 문제

문서의 링크 검사가 이름에 공백이 있는 파일을 읽지 않고 통과시킵니다. 그 파일의 끊긴
링크는 아무도 알리지 않습니다.

## 근거

v1.2.0의 검사를 임시 저장소에서 2026-01-05에 실행했습니다. 두 파일에 같은 끊긴 링크를
넣었습니다.

| 파일 이름    | 검사 결과     |
| ------------ | ------------- |
| `note.md`    | 끊긴 링크 1개 |
| `my note.md` | 통과          |

파일 목록을 공백으로 나누는 것이 원인입니다. 이 저장소는 `git ls-files -z`로 받아
고쳤습니다.

## 제안

- 파일 목록을 `-z`로 받아 NUL 문자로 나눕니다.
- 이름에 공백이 있는 파일을 시험에 하나 더합니다.

## 확인하지 않은 것

- 이름에 줄바꿈이 있는 파일은 시험하지 않았습니다.
```

##### 왜 좋은가

- 원인 하나만 다룹니다.
- 판, 날짜, 방법이 있어 다시 해 볼 수 있습니다.
- 확인하지 않은 것을 숨기지 않습니다.

## 적용과 확인

### 적용 방법

구조와 자세함만 따르고 문장은 가져오지 않습니다.

### 확인 기준

쓴 이슈를 위의 세 가지 이유에 맞춰 다시 읽습니다.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [양식](../assets/issue.md)

### 외부 근거

외부 자료를 따르지 않습니다.
