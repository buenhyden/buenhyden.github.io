---
title: "사이트 테스트"
version: "3.0.0"
type: "common/service-readme"
status: "active"
owner: "qa-engineer"
updated: "2026-12-18"
---

# 사이트 테스트

## Service

### Purpose

Vitest 계약·단위 테스트와 Playwright 정적 내보내기 브라우저 테스트를 찾는 색인입니다.
실행기 설정과 품질 관문 경계는 루트 `package.json`, `vitest.config.ts`, `playwright.config.ts`가 소유합니다.

Vitest는 `tests/contracts/**/*.test.ts`와 `tests/unit/**/*.test.{ts,tsx}`를 실행하고 `tests/e2e/`는 제외합니다.
Playwright는 `testDir: "./tests/e2e"`와 `testMatch: ["**/*.spec.ts"]`로 정적 내보내기(`out/`) 브라우저 검증을 실행합니다.
GitHub Pages 워크플로 계약 테스트는 `.github/scripts/validate-pages-workflow.test.mjs`가 소유하며 `npm run test:workflows`로 실행합니다.

### Interfaces

| 직계 항목                  | 찾을 내용                                                                                                             |
| :------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| [contracts/](./contracts/) | 콘텐츠 스키마·DRP 정책·태그 레지스트리·공개 경계 Vitest 계약 테스트                                                   |
| [unit/](./unit/)           | `content-loader`, 가중치 검색·KO/EN 격리·XSS 새니타이즈, `<EditorialAdSlot />`, 정적 감사 스크립트 Vitest 단위 테스트 |
| [e2e/](./e2e/)             | Playwright `./out` 정적 내보내기 브라우저·반응형·패럴랙스·SEO/피드 검증(`static-export.spec.ts`)                      |
| [AGENTS.md](./AGENTS.md)   | 에이전트용 테스트 작업 루트 진입                                                                                      |

Related Documents:

- [실행·품질 명령](../package.json)
- [단위·계약 발견](../vitest.config.ts)
- [브라우저 발견](../playwright.config.ts)
- [테스트 서버](../scripts/test/README.md)
- [사이트 자동화](../scripts/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다.
계약·단위 테스트는 Vitest, 정적 내보내기 브라우저 테스트는 Playwright(Chromium 필요)로 실행합니다.
`npm run test:e2e` 실행 전 `npm run build`로 `./out` 정적 산출물을 생성해야 합니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 콘텐츠·스키마·경계 계약은 `tests/contracts/`, 모듈·컴포넌트·스크립트 로직은 `tests/unit/`, `./out` 브라우저·응답 검증은 `tests/e2e/`에 둡니다.
2. 테스트는 현재 구현된 동작만 보호하며, 폐기된 경로·스크립트·프로필의 기대값을 재생산하지 않습니다.
3. 비밀값·배포 토큰·자격증명은 문서·테스트·로그에 노출하지 않습니다.
4. 변경 뒤 관련 명령과 실제 결과를 소유 Task에 기록합니다.

## Checks

### Readiness

아래 명령은 관련 구현이 바뀔 때 작업 범위에 맞춰 선택하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run test:contracts
npm run test:unit
npm run test:workflows
npm run build
npm run verify:export
npm run test:e2e
```

전체 로컬 품질 관문은 `npm run quality:gate`입니다.

### Failure Handling

이 폴더의 소유자는 `qa-engineer`입니다(frontmatter 기준). `playwright.config.ts`는 CI에서 재시도 정책을 관리하며
로컬 기본 재시도는 0회입니다. 실제 재시도나 실패가 발생하면 소유 Task에 최초 실패·환경·명령·종료 코드를 기록합니다.
수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다.
