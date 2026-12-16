---
title: "사이트 테스트"
version: "2.0.2"
type: "common/service-readme"
status: "active"
owner: "qa-engineer"
updated: "2026-12-15"
---

# 사이트 테스트

## Service

### Purpose

Vitest 단위·통합 테스트, Playwright 브라우저·내보내기 요청 테스트와 이미지 원본 도구의 Node 테스트를 찾는 색인입니다.
실행기 설정과 출시 대상·수동 진단의 경계는 패키지 명령과 설정이 소유합니다.

Vitest는 `tests/unit/**/*.unit.test.{ts,tsx}`와 `tests/integration/**/*.integration.test.{ts,tsx}`를
선택하고 `tests/e2e/`는 제외합니다. Playwright는 `testDir: "./tests/e2e"`와 `testMatch: ["**/*.spec.ts"]`로
브라우저 사례를 찾습니다. Node 내장 실행기 테스트는 `npm run test:node`가 `tests/node/`에서 실행합니다.
`support/`의 공통 설정과 직접 소비자가 있는 공유 입력을 포함합니다. 앱·빌드·서버 구현과
소비자·복구 증거 없는 입력 교체·삭제는 범위 밖입니다.

### Interfaces

| 직계 항목                      | 찾을 내용                                                                                             |
| :----------------------------- | :---------------------------------------------------------------------------------------------------- |
| [unit/](./unit/)               | Vitest 단위 테스트: `app`, `components`, `contexts`, `contracts`, `lib`, `scripts`가 소스 위치를 따름 |
| [integration/](./integration/) | Vitest 통합 테스트(`*.integration.test.*`): 여러 모듈 경계를 함께 검증                                |
| [e2e/](./e2e/)                 | Playwright 브라우저·내보내기 요청 사례(`*.spec.ts`)                                                   |
| [node/](./node/)               | 이미지 원본 도구의 Node 내장 실행기 테스트                                                            |
| [support/](./support/)         | 공통 Vitest 설정과 공유 테스트 도우미                                                                 |
| [fixtures/](./fixtures/)       | 직접 소비되는 테스트 입력                                                                             |

브라우저 사례(`e2e/`):

| 파일                           | 찾을 내용                                                  |
| :----------------------------- | :--------------------------------------------------------- |
| a11y-smoke.spec.ts             | 접근성 위반·키보드 탐색 스모크                             |
| browser-regression.spec.ts     | 편집 화면·경로·미디어·상호작용 회귀                        |
| distilled-chrome.spec.ts       | 독자 방향·메타데이터·페이지 제어의 평평한 배치             |
| filter-on-demand.spec.ts       | Categories·Tags·Series 정체성과 언어·테마 탐색             |
| home-tabs.spec.ts              | Home 읽기 경로·언어별 대표·반응형 우선순위                 |
| profile-hero.spec.ts           | About 프로필·주석·언어별 첫 화면                           |
| reader-layouts.spec.ts         | 콘텐츠 모드·폭별 독자 rail·목차 배치                       |
| reader-rich-markdown.spec.ts   | 합성 표·이미지·코드 창·Mermaid 테마 전환                   |
| reader-travel.spec.ts          | 합성 지도·위치 데이터·타일 차단·키보드·JS 비활성 대체 표시 |
| request-smoke.spec.ts          | 정적 응답·UTF-8·빌드 식별자·언어 스모크                    |
| responsive-adaptation.spec.ts  | 화면 계열별 유효 폭·열·입력 방식 적응                      |
| search-smoke.spec.ts           | 검색 결과와 키보드 페이지 진입                             |
| structured-data-export.spec.ts | 정적 HTML의 JSON-LD 구조·본문 일치와 KO/EN hydration 검증  |
| surfaces-smoke.spec.ts         | 주요 화면의 표시·편집 우선순위 스모크                      |
| theme-persistence.spec.ts      | 밝은·어두운 테마 전환과 재로딩 유지                        |
| typography-visual.spec.ts      | 한국어·영어 글꼴·재배치·확대·동작 감소                     |

Related Documents:

- [실행·출시 명령](../package.json)
- [단위·통합 발견](../vitest.config.ts)
- [브라우저 발견](../playwright.config.ts)
- [테스트 서버](../scripts/test/README.md)
- [사이트 자동화](../scripts/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 저장소 루트의 `.nvmrc`(`26`)입니다. 단위·통합 테스트는 Vitest(`vitest ^5.0.5`), 브라우저·내보내기 요청 테스트는 Playwright(`playwright ^1.60.0`)로 실행하며 브라우저 검증에는 Chromium이 필요합니다. 두 실행기의 발견 규칙은 `vitest.config.ts`와 `playwright.config.ts`가 소유합니다.

이 폴더의 테스트는 직접 소비되는 합성 입력(`fixtures/`)과 격리된 모의 객체로 동작하며, 지도 사례는 합성 지도·위치 데이터를 쓰고 타일을 차단합니다(`reader-travel.spec.ts`). 새 이진 입력은 목적·소유 테스트·복구를 기록하고, 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 노출하지 않습니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. 격리 로직·구성요소는 Vitest, 브라우저·내보내기는 Playwright로 먼저 실행기를 선택합니다.
2. Vitest는 소유 모듈의 상대 위치를 따릅니다. 여러 사례가 있는 `src/lib/posts.ts`는
   `tests/unit/lib/posts/`에 모으고 구성요소는 해당 구성요소 경로에 둡니다.
3. 단일 모듈이 소유하지 않는 패키지 불변식과 사이트 스크립트·빌드 설정 검증은 `unit/`의 해당 하위 폴더, 여러 모듈을 함께 검증하는 사례는 `integration/`, 이미지 원본 도구의 Node 테스트는 `node/`에 둡니다.
   Commitlint 검증도 이 저장소에 둡니다. 초안·프롬프트 검증은 이 저장소가 아니라
   원본 작업공간이 맡습니다.
4. Playwright 사례는 `e2e/`에 평평하게 둡니다. 출시 사례는 사용자에게 보이는 선택자와
   화면 상태를 기다리는 단언을 사용하고 별도 승격 없이 디버그 사례를 출시 명령에 넣지 않습니다.
5. 새 이진 입력은 목적·소유 테스트·복구를 기록합니다. 시나리오 모의 객체는 입력별로
   격리하고 공통 Vitest 설정은 기반 모의 객체만 보관합니다.
6. 변경 뒤 최소 관련 명령과 결과를 Task에 기록합니다. 공개 분류는 복수 `categories`를
   소비하며 단수 대체 경로를 복구하지 않습니다. 현재 프로필 레지스트리·검증기를 사용하고
   완료된 이관 증거를 웹 입력으로 복제하지 않습니다.

실행과 수동 진단:

단위는 `npm run test:unit`, 통합은 `test:integration`으로
로컬에서 명시적으로 선택하며 두 집합은 겹치지 않습니다. `test`는 기존 결합 발견을
유지합니다. 커버리지는 별도 로컬 `test:coverage`이며 현재 임계값을 유지합니다.
private Actions·staged hook·fast/full QA는 이를 자동 반복하지 않으며, 변경한 웹 동작에
필요한 unit·통합 결과는 소유 Task에 따로 기록합니다. 실제 동작 회귀를 유지하고 완료
문서·폐기 파일·소스 문자열·과거 수량의 고정 기대값은 현재 계약으로 재생산하지 않습니다.
출시 브라우저는
`test:browser`, 요청 검증은 `verify:export`, 빌드와 요청·브라우저 조합은 `test:smoke`,
전체 로컬 검증은 `npm run quality:gate`를 사용합니다.
빌드·요청·브라우저 조합의 전체 명령은 `npm run test:smoke`입니다. 콘텐츠 계약은
`npm run validate:content-contracts`가 맡습니다.

현재 `test:browser:release`는 내보낸 산출물에서 `browser-regression`,
`filter-on-demand`, `home-tabs`, `profile-hero`, `a11y-smoke`,
`structured-data-export`를 실행합니다.
`test:browser:content-fixtures`는 격리된 합성 원고로 `reader-layouts`,
`responsive-adaptation`, `typography-visual`, `reader-travel`, `reader-rich-markdown`을
실행합니다. 시험용 원고는 `fixtures/reader-corpus.mjs`가 만들며 production에서는
공개하지 않습니다. 합성 본문 검사는 실제 출판 원고별 검토나 실제 구성원이 있는
시리즈 화면 검증을 대신하지 않습니다. 합성 원고에는 `zk_source`·`zk_sources`를 넣지
않습니다. 정본 출처 관계는 실제 `content/` 전체에서 인증하고, 허용된 저장소 내부
fixture 경로에서는 표시할 합성 원고만 선택합니다. 정본 변조·출처 누락·동일 식별자의 바이트 불일치와
경로 리디렉션 거부는 별도의 회귀가 유지합니다.
`test:browser:development`는 `build:development`가 만든 `out-development` 개발 산출물에서
`search-smoke`, `surfaces-smoke`, `theme-persistence`, `distilled-chrome`을 실행합니다.
이 산출물은 `build:manifest`와 같은 RSC·HTML 정규화를 거칩니다. 공개 글이 없는
production 산출물에서 이 사례들은 명시적으로 건너뜁니다. CI 배치는 품질 실행 소유자가 정합니다.

## Checks

### Readiness

공개 데이터 회귀 경계:

이미지 최적화의 기존 `unit/scripts/optimize-images.unit.test.ts`는 새 출력 공개 전
미완료 소유권 기록, 기록 저장·완료 실패 뒤 재시도, 명시적인 이전 root 복구를 검사합니다.
복구는 원본·변환 설정·출력 해시·완전한 디코드가 일치해야 하며, 공개 바이트를 바꾸지 않습니다.
뒤쪽 파일 불일치에 따른 부분 복구 거부, 위험한 key·연결 경로 거부와 기본 unknown-target
거부도 유지합니다. `preflight`와 미디어 선택기·Markdown 소비자 회귀를 함께 선택합니다.

순수 레지스트리·선택기는 콘텐츠 라이브러리 테스트, 렌더러는 구성요소 위치,
파일 시스템 일치는 계약 테스트, 경로·상호작용은 평평한 Playwright 사례로 검증합니다.
빈 승인 입력의 빈 레지스트리, 실제 원본 SHA·권리·의미 참조·디코드 치수 검사,
작성 미디어 우선과 정확한 정체성의 승인 등록 선택, 미일치 시 null을 검사합니다.
미디어 역할은 원고의 `content_subkind`를 사용하며 공개 분류의 `role`과 구분합니다.
미디어 없는 모음 행, 원시 썸네일 없는 검색 문서, 구성원 분류 일치와 Series 정렬,
실제 참조 자산 전달·미참조 HOLD 제외·옛 공개 별칭 정리의 경계도 포함합니다.

검색은 언어별 페이지 링크 하나와 동시 모달 호출 부재를 검사하며 각 진입점의 `href`를
단언합니다. `HeaderTools`·`FeaturedEssay`는 부정 원본 테스트만으로 삭제하지 않습니다.
운영 코드의 import·렌더링·키보드 진입·설정·별칭·테스트에서 사용 여부를 조사합니다. 실제 모달 소비자가
남으면 이름 있는 대화상자·초점 제한·Escape·정확한 초점 복귀 검증을 유지합니다.
미사용이면 별도 검토 작업에서 대체·삭제·회귀·복구 경계를 정합니다.

실행과 검증 명령:

아래 명령은 관련 원본·구현이 바뀔 때 작업 범위에 맞춰 선택합니다.
문서만 고친 경우에는 문서·링크 검사를 사용하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run test:browser:release
npm run test:browser:content-fixtures
npm run verify:export
```

```bash
npm run build:development
npm run test:browser:development
```

이미지 원본 도구의 Node 테스트:

```bash
node --test --test-isolation=none --test-concurrency=1 tests/node/assets/*.test.mjs
```

### Failure Handling

이 폴더의 소유자는 `qa-engineer`입니다(frontmatter 기준). 확인할 대상은 Checks의 명령 결과와 아래 재시도 기록이며, 실제 재시도가 발생하면 해당 Task에 최초 실패·retry 결과·환경·소유자 후속 조치를 기록합니다. 점검이 실패했는데 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면 작업을 멈추고 운영자에게 확인합니다. 운영자의 기록된 답변이 있을 때만 재개하며, 실제 명령과 결과는 실패와 실행하지 않은 검사까지 소유 Task에 기록합니다.

재시도 소유자와 재검토:

`playwright.config.ts`는 CI에서 2회, 로컬에서 0회 재시도를 설정합니다.
아래 기록은 발견된 각 파일의 모든 테스트와 두 프로젝트(chromium/mobile-chrome)에
적용됩니다. 개별 retry override는 현재 없습니다. 재시도 가능 대상의 운영 소유권을
기록하며 실제 flaky 관찰이나 실패 면제를 뜻하지 않습니다. 실제 재시도가 발생하면
해당 Task에 최초 실패·retry 결과·환경·소유자 후속 조치를 기록합니다.
기한은 두지 않으며, 실제 재시도가 관찰되면 소유자가 결과와 설정을 재검토합니다.
소유자나 재검토 조건이 빠진 사례는 이 표에 추가해 기록합니다. 신규 파일도 자동
발견되어 명시적 등록이 필요합니다. 실패를 숨기는 blanket allowlist는 없습니다.

| 테스트 파일                    | 소유자      | 재검토 조건                                           | 현재 관찰                                     |
| :----------------------------- | :---------- | :---------------------------------------------------- | :-------------------------------------------- |
| a11y-smoke.spec.ts             | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| browser-regression.spec.ts     | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| distilled-chrome.spec.ts       | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| filter-on-demand.spec.ts       | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| home-tabs.spec.ts              | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| profile-hero.spec.ts           | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| reader-layouts.spec.ts         | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| reader-rich-markdown.spec.ts   | qa-engineer | 실제 재시도 또는 렌더러·테마 계약 변경 시             | 로컬 재시도 0회; 합성 본문 브라우저 검증 완료 |
| reader-travel.spec.ts          | qa-engineer | 실제 재시도 또는 지도·위치 계약 변경 시               | 로컬 재시도 0회; 합성 지도 브라우저 검증 완료 |
| request-smoke.spec.ts          | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| structured-data-export.spec.ts | qa-engineer | 실제 재시도 관찰 또는 JSON-LD·SSR·페이지 분류 변경 시 | 재시도 가능; 실제 flaky 관찰 미실행           |
| responsive-adaptation.spec.ts  | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| search-smoke.spec.ts           | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| surfaces-smoke.spec.ts         | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| theme-persistence.spec.ts      | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
| typography-visual.spec.ts      | qa-engineer | 실제 재시도 관찰 시                                   | 재시도 가능; 실제 flaky 관찰 미실행           |
