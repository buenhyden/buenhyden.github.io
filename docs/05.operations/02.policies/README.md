---
title: "운영 정책 색인"
version: "2.2.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
layer: "operations"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 운영 정책 색인

## 문서 개요

### 목적과 독자

사이트 운영에서 사람이 지키는 승인, 보안, 예외 경계(예: token 예외)를 정하는 Policy를 찾는 곳입니다.
독자는 운영 경계를 확인하려는 사람과 `doc-writer`, `security-analyst` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 에이전트의 승인 경계는
[승인 정책](../../00.workspace/04.quality/0003-approval.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

이 폴더에는 이 README와 `####-<slug>.md` 형식의 Policy 문서만 둡니다.

Active Documents:

| Path                                                                                       | Purpose                                                                                 |
| :----------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------- |
| [0001-public-boundary-and-privacy-policy.md](./0001-public-boundary-and-privacy-policy.md) | `POL-0001` — 공개 경계·콘텐츠 정제·비수확 연락처·로케일 격리·개인정보·AdSense 운영 정책 |

##### Owners

이 폴더의 문서는 `operation/policy` 프로필의 Policy이며 `POL-####` ID를 가집니다. Policy는 의무, 금지, 예외, 검토 주기를 정합니다.

- [템플릿](../../99.templates/README.md)
- [정책 템플릿](../../99.templates/02.templates/05.operations/policy.template.md)

## 적용과 확인

### 적용 방법

형식, 필수 heading, 경로, ID, 상태는 [레지스트리](../../99.templates/registry.json)에서 확인합니다.
token이나 비밀값 예외는 범위, 소유자, 만료, 폐기 경로를 함께 적습니다.

- [운영 루트](../README.md)
- [운영 안내](../01.guides/README.md)
- [실행 절차](../03.runbooks/README.md)

### 확인 기준

`operation/policy` 프로필은 `draft`에서 `in-review`를 거쳐 `active`가 되고 `deprecated`, `superseded`, `retired`로 끝납니다.
발급한 ID는 다시 쓰지 않으며 처분된 문서는 ID와 현행 소유자로 인용하고 링크하지 않습니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
