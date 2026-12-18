---
title: "buenhyden.github.io"
version: "3.0.4"
type: "common/root-readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-19"
---

# buenhyden.github.io

## Purpose

`https://buenhyden.github.io/`의 단독 이중언어(`ko` / `en`) 개인 에디토리얼 블로그 저장소입니다.
Next.js App Router 정적 내보내기(`output: "export"` -> `./out`, `trailingSlash: true`)와
로컬 벤더링된 `@buenhyden/design-system`(`vendor/design-system`)을 사용해 외부 비공개 패키지 토큰이나
런타임 서버 없이 자급자족으로 빌드·검증·배포합니다. 별도 사업 사이트 및 API는 비공개 `hy-business.web`
저장소로 분리되어 있으며, 이 저장소의 공개 경계 검사가 사업 자산 반입을 차단합니다.

### Audience

사이트의 화면·콘텐츠·설정·빌드·배포를 유지보수하는 사람과 에이전트, 그리고 발행 PR을 검토하는 운영자가 읽습니다.

### Outcome

- 공개 출력은 `content/`의 게시본(`draft: false`)에서만 만들어지며, 초안·비공개 경로·비밀값·사업 자산은 이 저장소에 들어오지 않습니다.
- 발행 글은 `blog-data`가 여는 발행 PR(`content/`, `public/`, `config/`)로 들어오며, 운영자가 검토 후 `main`에 병합합니다.
- `main` 병합 시 Pages 배포 워크플로(`.github/`)가 자급자족 빌드(`prebuild` -> `build` -> `verify:export`) 후 GitHub Pages로 배포하고 라이브 스모크 검사를 수행합니다.

## Getting Started

### Prerequisites

Node.js 26 이상이 필요합니다. 기준은 `package.json`의 `engines.node`(`>=26`)와 `.nvmrc`(`26`)입니다.
Playwright 정적 내보내기 E2E 검증에는 Chromium이 필요합니다. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 쓰지 않습니다.

### First Use

저장소 루트에서 실행합니다.

```bash
npm ci
npm run prebuild
npm run typecheck
npm run test:contracts
npm run test:unit
npm run dev
```

개발 서버는 `--hostname 127.0.0.1`로 묶입니다. 정적 내보내기 산출물은 `out/`에 생성됩니다.

자주 쓰는 명령:

| 목적                      | 명령                                                                                        |
| :------------------------ | :------------------------------------------------------------------------------------------ |
| 빌드 전 생성·검증         | `npm run prebuild` (`build:media`, `validate:config-contracts`, `generate:seo-search`)      |
| 개발·정적 빌드            | `npm run dev`, `npm run build`, `npm run build:ci`                                          |
| 정적 코드 검사            | `npm run lint`, `npm run format:check`, `npm run typecheck`                                 |
| 계약·단위·워크플로 테스트 | `npm run test:contracts`, `npm run test:unit`, `npm run test:workflows`                     |
| 공개 경계·초안·문서 검사  | `npm run validate:boundary`, `npm run validate:draft-guard:strict`, `npm run validate:docs` |
| 정적 내보내기 감사·E2E    | `npm run verify:export`, `npm run test:e2e`                                                 |
| 종합 품질 관문            | `npm run quality:gate`                                                                      |

## Repository Map

### Current Paths

| Path                                           | Purpose                                                                                                     |
| :--------------------------------------------- | :---------------------------------------------------------------------------------------------------------- |
| [src/](./src/README.md)                        | Next.js App Router 페이지·컴포넌트·i18n·로더·SEO·생성 매니페스트                                            |
| [vendor/](./vendor/)                           | 로컬 벤더링된 `@buenhyden/design-system` (테마 CSS·타이포그래피·UI 프리미티브)                              |
| [content/](./content/)                         | 게시된 이중언어 항목(`entries`), 주제(`topics`), 시리즈(`series`), 프로필(`pages`)                          |
| [config/](./config/README.md)                  | 타입화된 사이트 설정(`site/`), 분류·DRP(`taxonomy/`), JSON Schema(`schemas/`), 콘텐츠 템플릿(`templates/`)  |
| [public/](./public/)                           | 경량 `.avif`/`.webp` 공개 이미지 및 `prebuild` 생성 정적 피드·검색 색인                                     |
| [scripts/](./scripts/README.md)                | 미디어·SEO/검색 생성, 정적 내보내기 감사, 설정·문서·경계 검증, 테스트 서버, 에이전트 런타임                 |
| [tests/](./tests/README.md)                    | 계약(`contracts/`), 단위(`unit/`), Playwright `./out` E2E(`e2e/`) 테스트                                    |
| [.github/](./.github/)                         | 자급자족 CI·Pages 배포·Release Please 워크플로와 정책 회귀 테스트                                           |
| [docs/](./docs/README.md)                      | Stage 00~99 요구사항·아키텍처·명세·운영 가이드(`GDE-0001~0002`)·정책(`POL-0001`)·Runbook(`RUN-0003`)·템플릿 |
| [.agents/](./.agents/README.md)                | 에이전트 공통 정책·Role·Skill 및 Antigravity 투영                                                           |
| [.claude/](./.claude/README.md)                | Claude 연결 설정·Hook·역할 미러                                                                             |
| [.codex/](./.codex/README.md)                  | Codex 연결 설정·규칙·역할 투영                                                                              |
| [PRODUCT.md](./PRODUCT.md)                     | 블로그 제품 목적·라우트·SEO/AEO·AdSense 계약                                                                |
| [DESIGN.md](./DESIGN.md)                       | 시각·타이포그래피·3-평면 패럴랙스·접근성·CLS 디자인 계약                                                    |
| [AGENTS.md](./AGENTS.md)                       | 에이전트 공통 진입점                                                                                        |
| [package.json](./package.json)                 | 명령·의존성·Node 기준                                                                                       |
| [next.config.ts](./next.config.ts)             | 정적 내보내기(`output: "export"`, `trailingSlash: true`) 설정                                               |
| [tsconfig.json](./tsconfig.json)               | TypeScript 경로·검사 설정                                                                                   |
| [vitest.config.ts](./vitest.config.ts)         | 계약·단위 테스트 발견·커버리지 설정                                                                         |
| [playwright.config.ts](./playwright.config.ts) | `./out` 정적 내보내기 브라우저 테스트 설정                                                                  |
| [eslint.config.mjs](./eslint.config.mjs)       | ESLint 규칙                                                                                                 |
| [commitlint.config.ts](./commitlint.config.ts) | Conventional Commits 메시지 규칙                                                                            |
| [CHANGELOG.md](./CHANGELOG.md)                 | 사이트 변경 기록                                                                                            |

`out/`, `src/generated/image-manifest.json`, `public/{search-index.*.json,rss.*.xml,feed.xml,sitemap.xml,robots.txt,.nojekyll}`는 생성 산출물이며 직접 수정하지 않고 `npm run prebuild` 또는 `npm run build`로 재생성합니다.

### Owners

| 영역                       | 소유자                 |
| :------------------------- | :--------------------- |
| 화면·구성요소·디자인       | `frontend-implementer` |
| 로더·검색·prebuild 자동화  | `backend-implementer`  |
| 테스트·정적 내보내기 감사  | `qa-engineer`          |
| 워크플로·배포·운영 Runbook | `devops-engineer`      |
| 문서·에이전트 거버넌스     | `doc-governor`         |
| 게시본 병합·배포 승인      | 운영자                 |

## Support

### Help

배포 및 브랜치 흐름([문서](./docs/README.md), `WS-PRC-0004`·`RUN-0003`):

- 브랜치 전략은 실무 축약형("개발은 `feature/*`, 통합은 `dev`, 배포는 `main`", 긴급 수정 `hotfix/*` -> `main` 후 `dev` 역병합)을 따릅니다.

1. `feature/* -> dev` 통합 PR에서는 CI 워크플로(`.github/`)가 Fast Integration Tier(린트·타입·계약·단위·워크플로·문서·콘텐츠 계약 검사)를 실행하고 무거운 정적 빌드·Playwright E2E는 중복 실행하지 않습니다.
2. `dev -> main` 승격 PR(또는 `hotfix/*`·`publication/*` -> `main`)에서는 Release/Promotion Tier(정적 내보내기 빌드·`verify:export`·Playwright E2E·문서 범위 감사)를 실행하며, `dev`에서 이미 검증된 단위·린트 검사는 중복하지 않습니다.
3. `main` 병합(또는 승인된 수동 실행) 시 Pages 배포 워크플로가 외부 비밀값 없이 자급자족으로 `npm ci` -> `npm run prebuild` -> `npm run build` -> `npm run verify:export`를 수행하고 `./out`을 GitHub Pages에 배포한 뒤 `smoke_post_deploy`로 라이브 라우트·피드·404·HTML 서명을 검증합니다.

### Related Documentation

- [제품 명세](./PRODUCT.md)
- [디자인 명세](./DESIGN.md)
- [문서 안내](./docs/README.md)
- [사이트 자동화](./scripts/README.md)
- [테스트](./tests/README.md)
- [설정 원본](./config/README.md)

```bash
npm run test:workflows
npm run verify:export
```
