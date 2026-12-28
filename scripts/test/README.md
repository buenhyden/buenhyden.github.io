---
title: "웹 내보내기 테스트 서버"
version: "2.1.2"
type: "common/service-readme"
status: "active"
owner: "qa-engineer"
updated: "2026-12-28"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 웹 내보내기 테스트 서버

## 문서 개요

### 목적과 독자

브라우저·요청 테스트가 정적 산출물(`out/`)을 동일한 방식으로 읽도록 돕습니다. 실행 서버는
`serve-static-out.mjs`이며 `playwright.config.ts`의 `webServer`가 이를 직접 기동합니다.

기본 서버는 `out/` 정적 파일, `trailingSlash` 디렉터리 `index.html`, 그리고 브랜드 `404.html`
대체 응답을 제공합니다. `SMOKE_HOST`, `PORT` 환경 변수와 생성된 산출물을 입력으로 사용합니다.
운영 서버·테스트 사례·빌드 산출물 생성은 각 담당 경로의 책임입니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Node.js 26.13.1 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26.13.1`)와 저장소 루트의 `.nvmrc`(`26`)입니다.
Playwright E2E 테스트(`npm run test:e2e`) 실행 전에 `npm run build`로 `out/` 산출물이 준비되어 있어야 합니다.
브라우저 검증에는 Chromium이 필요하며, 미리 설치된 브라우저 빌드를 쓰는 호스트는 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 지정할 수 있습니다.

### 본문과 규칙

#### Service

##### Interfaces

| 직계 항목                                      | 찾을 내용                                      |
| :--------------------------------------------- | :--------------------------------------------- |
| [serve-static-out.mjs](./serve-static-out.mjs) | `out/` 정적 내보내기와 404 응답 제공 HTTP 서버 |

#### Failure Handling

이 폴더의 소유자는 `qa-engineer`입니다(frontmatter 기준). 확인할 대상은 확인 기준에 적은 명령의 종료 코드와
포트 바인딩·404 응답 상태 코드입니다. 바인딩·샌드박스 실패는 실제 명령·종료 코드와 입력을 보존하고
원본 회귀와 실행 환경 제약을 구분합니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나
필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다.

## 적용과 확인

### 적용 방법

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 변경 전 `playwright.config.ts`와 `package.json`의 `test:e2e`, `verify:export` 명령을 읽습니다.
2. 호스트·포트·루트·404 응답 변경은 설정·패키지 명령과 함께 확인합니다.
3. 서버 동작 변경 뒤 `npm run verify:export`와 `npm run test:e2e`를 실행합니다.
4. 임시 문제 해결 스크립트를 누적하지 않습니다.

### 확인 기준

서버 동작을 바꾼 뒤에는 `npm run verify:export`와 `npm run test:e2e`를 실행해 종료 코드 0을 확인합니다.

## 관계와 출처

### 관련 문서

- [사이트 자동화](../README.md)
- [테스트 명령](../../package.json)
- [Playwright 설정](../../playwright.config.ts)
- [테스트 사례](../../tests/README.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
