---
title: "웹 내보내기 테스트 서버"
version: "1.4.0"
type: "common/service-readme"
status: "active"
owner: "qa-engineer"
updated: "2026-12-15"
---

# 웹 내보내기 테스트 서버

## Service

### Purpose

브라우저·요청 테스트가 정적 산출물을 동일한 방식으로 읽도록 돕습니다. 실행 서버는
`serve-static-out.mjs`이며 서버 선택은 `playwright-runtime.ts`가 맡습니다.

기본 서버는 `out/`과 브랜드 404 대체 응답을 제공합니다. `SMOKE_HOST`, `PORT`와
생성된 산출물을 입력으로 사용합니다. `verify:export`, `test:browser`, `test:smoke`의
실제 명령은 패키지가 소유합니다. 운영 서버·테스트 사례·빌드 산출물 생성은 각 담당 경로의 책임입니다.

### Interfaces

| 직계 항목                                                | 찾을 내용                                      |
| :------------------------------------------------------- | :--------------------------------------------- |
| [playwright-runtime.ts](./playwright-runtime.ts)         | 정적·개발 테스트 서버 선택                     |
| [serve-static-out.mjs](./serve-static-out.mjs)           | 정적 내보내기와 404 응답 제공                  |
| [serve-reader-fixtures.mjs](./serve-reader-fixtures.mjs) | 격리된 합성 원고의 개발 프로필 서버            |
| [reader-fixture-warmup.ts](./reader-fixture-warmup.ts)   | 독자 화면과 클라이언트 자산의 제한된 사전 준비 |

Related Documents:

- [웹 자동화](../README.md)
- [테스트 명령](../../package.json)
- [Playwright 연결](../../playwright.config.ts)
- [테스트 사례](../../tests/README.md)
- [산출물 준비](../build/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다. 브라우저 요청 테스트는 Playwright로 실행하며 Chromium이 필요합니다. 미리 설치된 브라우저 빌드를 쓰는 호스트는 아래 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 지정할 수 있습니다.

`CONTENT_DRAFT_FIXTURES=1`일 때만 `serve-reader-fixtures.mjs`가 합성 원고를
준비하고 격리 작업공간에서 development 프로필의 Next 서버를 실행합니다.
`BLOG_ENV=development`를 명시하며 기존 서버를 재사용하지 않습니다. 정본 content를
시험용 원고로 덮어쓰지 않고, 메타데이터와 명시적인 합성 본문을 사용합니다.
서버 준비 제한은 600초이며, 이후 `reader-fixture-warmup.ts`가 별도 300초 안에 고정된
로컬 경로와 자산을 확인합니다. 이는 개별 테스트의 단언 제한 시간을 바꾸지 않습니다. 그 외에는 `TEST_EXPORT` 여부와 관계없이
내보내기 서버를 사용하며 Playwright가 Next를 빌드하거나 시작하지 않습니다.
`TEST_EXPORT`는 `fullyParallel`과 `workers`만 바꿉니다.
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`를 지정하면 그 Chromium 실행 파일로 브라우저를
띄웁니다. 미리 설치된 브라우저 빌드가 이 Playwright 버전과 다른 호스트를 위한 선택 사항이며,
지정하지 않으면 Playwright가 번들 브라우저를 찾습니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 변경 전 Playwright 설정과 패키지의 내보내기·브라우저 명령을 읽습니다.
2. 호스트·포트·루트·응답 변경은 설정·패키지 명령과 함께 확인합니다.
3. 서버 동작 변경 뒤 요청 스모크와 브라우저 회귀 명령을 실행합니다.
4. 임시 문제 해결 스크립트를 누적하지 않습니다. 반복 도우미는 패키지 호출자와 실행 소유권을 먼저 정합니다.

## Checks

### Readiness

서버 동작을 바꾼 뒤에는 `package.json`의 `verify:export`(정적 요청)와 `test:browser`(출시 브라우저·개발 입력)를 선택해 실행하고 종료 코드 0을 확인합니다. `test:smoke`는 빌드를 포함하는 조합 명령이므로 네이티브 승인 프롬프트(`ask`)를 거쳐야 하며 승인 없이 실행하지 않습니다.

### Failure Handling

이 폴더의 소유자는 `qa-engineer`입니다(frontmatter 기준). 확인할 대상은 Checks의 명령 종료 코드와 서버 준비 제한(600초)·사전 준비 제한(300초)의 초과 여부입니다. 바인딩·샌드박스 실패는 실제 명령·종료 코드와 입력을 보존하고 원본 회귀와 실행 환경 제약을 구분합니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다. 운영자의 기록된 답변이 있을 때만 재개하며, 실제 명령과 결과는 실패와 실행하지 않은 검사까지 소유 Task에 기록합니다.
