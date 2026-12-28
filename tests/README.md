---
title: "사이트 테스트"
version: "3.4.3"
type: "common/service-readme"
status: "active"
owner: "qa-engineer"
updated: "2026-12-28"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 사이트 테스트

## 문서 개요

### 목적과 독자

Vitest 3계층 테스트(순수 단위·통합·코퍼스 계약)와 Playwright 정적 내보내기 브라우저·접근성 테스트를 찾는 색인입니다.
실행기 설정과 품질 관문 경계는 루트 `package.json`, `vitest.config.ts`, `playwright.config.ts`가 소유합니다.

Vitest는 기본 Node 환경으로 `tests/unit/**/*.test.{ts,tsx}`, `tests/integration/**/*.test.ts`, `tests/contracts/**/*.test.ts`를 실행하고(`*.tsx` 컴포넌트 테스트만 `happy-dom` 사용) `tests/e2e/`는 제외합니다.
Playwright는 `fullyParallel: true` 병렬 워커로 정적 내보내기(`out/`)의 반응형 레이아웃, 기능 흐름 및 `@axe-core/playwright` WCAG 2.1 A/AA 접근성을 검증합니다.
GitHub Pages 워크플로 계약 테스트는 `.github/scripts/validate-pages-workflow.test.mjs`가 소유하며 `npm run test:workflows`로 실행합니다.

### 책임과 적용 범위

이 폴더의 직접 자식과 쓰는 법을 안내합니다. 규칙과 승인은 연결한 정책이 소유합니다.

## 내용 계약

### 입력과 전제

Node.js가 필요하며, 판본은 저장소 루트의 `.nvmrc`와 `package.json`의 `engines.node`가 정합니다.
단위·통합·계약 테스트는 Vitest, 정적 내보내기 브라우저·접근성 테스트는 Playwright(Chromium 필요)로 실행합니다.
`npm run test:e2e` 실행 전 `npm run build`로 `./out` 정적 산출물을 생성해야 합니다.

### 본문과 규칙

#### Service

##### Interfaces

| 직계 항목                      | 찾을 내용                                                                                                                                  |
| :----------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| [unit/](./unit/)               | 프로세스를 띄우거나 실제 콘텐츠·분류 설정을 읽지 않는 순수 로직과 React 컴포넌트 Vitest 단위 테스트                                        |
| [integration/](./integration/) | Shiki/KaTeX/sanitize 마크다운 파이프라인 및 검증·감사·Husky CLI·Hook 어댑터 자식 프로세스 Vitest 통합 테스트                               |
| [contracts/](./contracts/)     | 실제 코퍼스와 `config/taxonomy`의 태그 레지스트리·초안 무누출·KO/EN 검색 색인 격리·주제별 프로필(DRP), 런타임 판본 고정 Vitest 계약 테스트 |
| [e2e/](./e2e/)                 | Playwright 병렬 `./out` 반응형(`375/768/1440px`), 기능·피드·404 및 `@axe-core/playwright` WCAG AA 브라우저 테스트                          |
| [AGENTS.md](./AGENTS.md)       | 에이전트용 테스트 작업 루트 진입                                                                                                           |

#### Failure Handling

이 폴더의 소유자는 `qa-engineer`입니다(frontmatter 기준). `playwright.config.ts`는 CI에서 재시도 정책을 관리하며
로컬 기본 재시도는 0회입니다. 실제 재시도나 실패가 발생하면 소유 Task에 최초 실패·환경·명령·종료 코드를 기록합니다.
수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다.

## 적용과 확인

### 적용 방법

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 순수 로직·컴포넌트는 `tests/unit/`, Shiki·자식 프로세스·임시 FS 통합은 `tests/integration/`, 실제 콘텐츠·`config/`를 읽는 계약은 `tests/contracts/`, `./out` 브라우저·접근성 검증은 `tests/e2e/`에 둡니다.
2. 테스트는 현재 구현된 동작만 보호하며, 폐기된 경로·스크립트·프로필의 기대값을 재생산하지 않습니다.
3. E2E는 한 테스트에 한 흐름만 담아, 앞선 실패가 다른 흐름을 가리지 않게 합니다.
4. `@story-matrix`는 발행 PR의 E2E에서 빼는 태그입니다. 글, 글의 이미지, 분류가 결과를 바꿀 수 없는 테스트에만 붙입니다.
5. 비밀값·배포 토큰·자격증명은 문서·테스트·로그에 노출하지 않습니다.
6. 변경 뒤 관련 명령과 실제 결과를 소유 Task에 기록합니다.

### 확인 기준

아래 명령은 관련 구현이 바뀔 때 작업 범위에 맞춰 선택하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run test:unit
npm run test:integration
npm run test:contracts
npm run test:workflows
npm run build
npm run verify:export
npm run test:e2e
```

전체 로컬 품질 관문은 `npm run quality:gate`입니다.

## 관계와 출처

### 관련 문서

- [실행·품질 명령](../package.json)
- [단위·통합·계약 발견](../vitest.config.ts)
- [브라우저 발견](../playwright.config.ts)
- [테스트 서버](../scripts/test/README.md)
- [사이트 자동화](../scripts/README.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
