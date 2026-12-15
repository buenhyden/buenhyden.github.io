---
title: "감사 참조 색인"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
layer: "references"
---

# 감사 참조 색인

## Responsibility

### Purpose

요구사항, 설계, 명세, 운영 문서가 인용하는 특정 시점의 감사 증거(예: 접근성, 성능, 공개 경계 감사)를 안내합니다.

### Excluded Responsibilities

감사 패키지와 구성원은 Registry의 `reference/audit-pack`, `reference/audit` 프로필에서 확인합니다.
감사는 증거이며 현재 정책, Task 상태, 승인 권한이 아닙니다. 소비자가 없어진 감사의 종료는
[수명주기 정책](../../00.workspace/03.process/0002-document-lifecycle.md)에서 확인합니다.

## Current Contents

### Paths

현재 감사 패키지가 없습니다. 첫 패키지는 `AUD-0001`입니다.

Active Documents:

해당 문서가 없습니다.

### Owners

패키지는 `reference/audit-pack`, 패키지 안의 개별 감사는 `reference/audit` 프로필을 따르는 비규범 증거입니다.
기록된 감사 출력은 캡처 당시의 바이트를 유지합니다.

- [참조 템플릿](../../99.templates/02.templates/README.md)
- [문서 정책](../../00.workspace/03.process/0003-documentation.md)

## Usage

### Entry Points

새 감사 패키지는 Registry의 `reference/audit-pack` 프로필과 [참조 템플릿](../../99.templates/02.templates/README.md)에서
시작하며 이 폴더의 쓰기는 `doc-governor`가 맡습니다. 관측 범위와 시점, 출처, 확인하지 않은 사항을 기록합니다.

- [참조 루트](../README.md)
- [연구](../01.research/README.md)
- [조회 자료](../03.data/README.md)

### Checks

패키지 프로필의 상태는 `draft`, `in-review`, `published`, `superseded`, `retired`입니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```
