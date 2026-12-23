---
title: "개발 환경 기준 안내"
version: "2.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 개발 환경 기준 안내

## 문서 개요

### 목적과 독자

개발 환경의 준비, Node와 도구 판본의 출처, GitHub 호스트 러너와 비밀값 경계, 변경 승인 기준을 안내합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 실제 값은 `.nvmrc`, 루트 `package.json`과 lockfile,
실행 명령은 `scripts/`가 소유합니다. 검증 절차는 [WS-QUA-0001](../04.quality/0001-validation.md)이 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                                         | Purpose                                                                                         |
| :----------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| [0002-environment-charter.md](./0002-environment-charter.md) | `WS-ENV-0002` — active — 툴체인 기준, 호스트 러너, 비밀값 경계 — `.nvmrc`, `test:workflows`(CI) |

##### Owners

정책 문서의 frontmatter `owner`가 내용을 소유합니다. 실제 판본은 위 판본 파일이, 공급자 권한과 Hook 문법은
`.claude/`, `.codex/`, `.agents/hooks.json` 설정이 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## 적용과 확인

### 적용 방법

런타임이나 도구 판본을 바꾸기 전에 [실행 환경 정책](./0002-environment-charter.md)을 읽습니다.

- [실행 환경 정책](./0002-environment-charter.md)

### 확인 기준

`node --version`을 `.nvmrc`와 비교하고, workflow를 바꾸면 `npm run test:workflows`를 실행합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
