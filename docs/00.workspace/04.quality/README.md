---
title: "품질 기준 안내"
version: "1.1.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-23"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 품질 기준 안내

## 문서 개요

### 목적과 독자

사이트 검사(lint, typecheck, 단위·통합 시험, build check, export 비교, 브라우저·smoke, 공개 경계)와
거버넌스 문서 검사의 선택 기준, 검증 절차, 승인 경계를 안내합니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 실행할 명령은 루트 `package.json`과 `scripts/`, CI는 `.github/`가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

Active Documents:

| Path                                       | Purpose                                                                                            |
| :----------------------------------------- | :------------------------------------------------------------------------------------------------- |
| [0001-validation.md](./0001-validation.md) | `WS-QUA-0001` — 변경 표면별 검사 명령과 순서 — 루트 `package.json` 스크립트, `scripts/validation/` |
| [0002-quality.md](./0002-quality.md)       | `WS-QUA-0002` — 위험별 검사 선택, 리뷰 등급, CI 배치, 증거 규칙 — `ci.yml`, `.husky/`              |
| [0003-approval.md](./0003-approval.md)     | `WS-QUA-0003` — 사이트 변경, 발행 PR, 릴리스, token의 승인 — 공급자 권한 Hook                      |

정책(`0002-quality.md`, `0003-approval.md`)은 무엇을 언제 확인하고 누가 결정하는지를,
`WS-QUA-0001`은 고른 검사를 실행하고 결과를 기록하는 절차를 소유합니다.

##### Owners

정책 문서의 frontmatter `owner`가 내용을 소유합니다.

- [워크스페이스 기준 안내](../README.md)

## 적용과 확인

### 적용 방법

작업 전과 완료 전에 [품질 정책](./0002-quality.md)에서 필요한 검사를 고르고 [검증 Runbook](./0001-validation.md)으로 실행합니다.

- [품질 정책](./0002-quality.md)

### 확인 기준

`npm run quality:gate`가 사이트 검사를 묶어 실행하며, 위험이 요구할 때만 선택합니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
