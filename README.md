---
title: "buenhyden.github.io"
version: "3.1.6"
type: "common/root-readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-22"
---

# buenhyden.github.io

## Purpose

`https://buenhyden.github.io/`의 단독 이중언어(`ko` / `en`) 개인 에디토리얼 블로그 저장소입니다.
Next.js 16 App Router 정적 내보내기(`output: "export"` -> `./out`, `trailingSlash: true`), React 19,
TypeScript 6, Tailwind CSS v4와 GitHub Packages의 `@buenhyden/design-system` v3를
사용해 런타임 서버 없이 빌드·검증·배포합니다. 설치에는 `read:packages` 토큰이 필요합니다(`GDE-0001`, [운영 문서](./docs/05.operations/README.md)).

6개 주제 서재(`daily`, `travel`, `learning`, `tech`, `making`, `culture`), 3-평면 패럴랙스 랜딩,
URL 동기화 아카이브, 로케일 분리 `⌘K` 가중치 검색, DRP 독자 뷰, 프로필·경력·프로젝트·스킬·개인정보
라우트를 정적 HTML로 제공합니다. 별도 사업 사이트 및 API는 비공개 `hy-business.web` 저장소로 분리되어
있으며, 이 저장소의 공개 경계 검사가 사업 자산 반입을 차단합니다.

### Audience

사이트의 화면·콘텐츠·설정·테스트·빌드·배포·거버넌스를 유지보수하는 사람과 에이전트, 그리고 발행 PR과
승격 PR을 검토하는 운영자가 읽습니다.

### Outcome

- 공개 출력은 `content/`의 게시본(`draft: false`)에서만 만들어지며, 초안·비공개 경로·비밀값·사업 자산은 이 저장소에 들어오지 않습니다.
- 발행 글은 `blog-data`가 여는 발행 PR(글, 본문 이미지, 분류 설정만 허용)로 들어오며, 운영자가 검토 후 `main`에 병합하고 `dev`와 동기화합니다.
- 사이트 산출물에 영향이 있는 `main` 병합 시 Pages 배포 워크플로(`.github/`)가 자급자족 단일 `npm run build`(자동 `prebuild`) -> `verify:export` 후 GitHub Pages로 배포하고 라이브 스모크 검사를 수행합니다(문서·거버넌스·테스트 전용 푸시는 `paths-ignore`로 생략, 수동 실행은 항상 배포).

## Getting Started

### Prerequisites

Node.js 26 이상이 필요합니다. 기준은 `package.json`의 `engines.node`(`>=26`)와 `.nvmrc`(`26`)입니다.
Playwright 정적 내보내기 E2E 검증에는 Chromium이 필요합니다. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 쓰지 않습니다.

### First Use

저장소 루트에서 실행합니다. `npm ci` 시 `prepare` 스크립트가 Windows·macOS·Linux 공용으로 `.husky/` Git 훅을 자동 등록합니다.

```bash
npm ci
npm run prebuild
npm run typecheck
npm run test:unit
npm run test:integration
npm run dev
```

개발 서버는 `--hostname 127.0.0.1`로 묶입니다. 프로덕션 정적 내보내기 산출물은 `npm run build`(`prebuild` 1회 자동 실행)로 `out/`에 생성합니다.

자주 쓰는 명령:

| 목적                      | 명령                                                                                                                                                                                                                         |
| :------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Git 훅 등록(크로스플랫폼) | `npm run prepare`                                                                                                                                                                                                            |
| 빌드 전 생성·검증         | `npm run prebuild` (`build:media`, `validate:config-contracts`, `generate:seo-search`)                                                                                                                                       |
| 개발·정적 빌드            | `npm run dev`, `npm run build`(자동 `prebuild` 포함), `npm run build:ci`                                                                                                                                                     |
| 정적 코드 검사            | `npm run lint`, `npm run format:check`, `npm run typecheck`                                                                                                                                                                  |
| 단위·통합·계약·워크플로   | `npm run test:unit`, `npm run test:integration`, `npm run test:contracts`, `npm run test:workflows`                                                                                                                          |
| 공개 경계·초안·문구·구조  | `npm run validate:config-contracts`, `npm run validate:content-structure`, `npm run validate:public-copy`, `npm run validate:boundary`, `npm run validate:draft-guard:strict`, `npm run validate:docs`, `npm run audit:deps` |
| 정적 내보내기 감사·E2E    | `npm run verify:export`, `npm run test:e2e`                                                                                                                                                                                  |
| 종합 품질 관문            | `npm run quality:gate`                                                                                                                                                                                                       |

## Repository Map

### Current Paths

| Path                                                       | Purpose                                                                                                                                |
| :--------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- |
| [src/](./src/README.md)                                    | Next.js App Router 페이지·컴포넌트·i18n·로더·검색·SEO·생성 매니페스트                                                                  |
| [content/](./content/)                                     | 게시된 이중언어 항목(`entries`), 주제(`topics`), 시리즈(`series`), 프로필(`pages`)                                                     |
| [config/](./config/README.md)                              | 타입화된 사이트 설정(`site/`), 분류·DRP(`taxonomy/`), JSON Schema(`schemas/`), 콘텐츠 템플릿(`templates/`)                             |
| [public/](./public/)                                       | 경량 `.avif`/`.webp` 공개 이미지 및 `prebuild` 생성 정적 피드·검색 색인                                                                |
| [root-files/](./root-files/README.md)                      | 공개 루트 선언·사이트 확인 원본(`ads.txt` 등)                                                                                          |
| [scripts/](./scripts/README.md)                            | 미디어·SEO/검색 생성, 정적 내보내기 감사, 설정·문서·경계 검증, 테스트 서버, 에이전트·Husky 자동화                                      |
| [tests/](./tests/README.md)                                | Vitest 3계층(`unit/`·`integration/`·`contracts/`), Playwright 병렬·WCAG AA E2E(`e2e/`) 테스트                                          |
| [.github/](./.github/)                                     | 4분류 자급자족 CI·PR 트리아지·Pages 배포·워크플로 계약·Release Please·디자인 시스템 릴리스 알림·Dependabot·라벨러·CODEOWNERS·PR 템플릿 |
| [.husky/](./.husky/)                                       | 로컬 Git 훅(커밋 전 staged 검사, 커밋 메시지 Commitlint, `main`/`dev` 직접 푸시 차단)                                                  |
| [docs/](./docs/README.md)                                  | Stage 00~99 요구사항·아키텍처·명세·운영 가이드(`GDE-0001~0003`)·정책(`POL-0001`)·Runbook(`RUN-0003`)·템플릿                            |
| [.agents/](./.agents/README.md)                            | 에이전트 공통 정책·Role·Skill 및 Antigravity 투영                                                                                      |
| [.claude/](./.claude/README.md)                            | Claude 연결 설정·Hook·역할 미러                                                                                                        |
| [.codex/](./.codex/README.md)                              | Codex 연결 설정·규칙·역할 투영                                                                                                         |
| [PRODUCT.md](./PRODUCT.md)                                 | 블로그 제품 목적·라우트·SEO/AEO·AdSense 계약                                                                                           |
| [DESIGN.md](./DESIGN.md)                                   | 시각·타이포그래피·3-평면 패럴랙스·접근성·CLS 디자인 계약                                                                               |
| [AGENTS.md](./AGENTS.md)                                   | 에이전트 공통 진입점                                                                                                                   |
| [CLAUDE.md](./CLAUDE.md)                                   | Claude Code 진입 심                                                                                                                    |
| [RTK.md](./RTK.md)                                         | 셸 명령 실행 규칙 안내                                                                                                                 |
| [package.json](./package.json)                             | 명령·의존성·Node 기준                                                                                                                  |
| [next.config.ts](./next.config.ts)                         | 정적 내보내기(`output: "export"`, `trailingSlash: true`) 설정                                                                          |
| [postcss.config.mjs](./postcss.config.mjs)                 | Tailwind CSS v4 PostCSS 설정                                                                                                           |
| [tsconfig.json](./tsconfig.json)                           | TypeScript 경로·검사 설정                                                                                                              |
| [vitest.config.ts](./vitest.config.ts)                     | 계약·단위·통합 테스트 발견·커버리지 설정                                                                                               |
| [playwright.config.ts](./playwright.config.ts)             | `./out` 정적 내보내기 브라우저 테스트 설정                                                                                             |
| [eslint.config.mjs](./eslint.config.mjs)                   | ESLint 규칙                                                                                                                            |
| [commitlint.config.ts](./commitlint.config.ts)             | Conventional Commits 메시지 규칙                                                                                                       |
| [release-please-config.json](./release-please-config.json) | Release Please 자동 릴리즈 설정([.release-please-manifest.json](./.release-please-manifest.json) 연동)                                 |
| [CHANGELOG.md](./CHANGELOG.md)                             | 사이트 변경 기록                                                                                                                       |

`out/`, `src/generated/image-manifest.json`, `public/{search-index.*.json,rss.*.xml,feed.xml,sitemap.xml,robots.txt,.nojekyll}`는 생성 산출물이며 직접 수정하지 않고 `npm run prebuild` 또는 `npm run build`로 재생성합니다.

### Owners

| 영역                         | 소유자                 |
| :--------------------------- | :--------------------- |
| 화면·구성요소·디자인         | `frontend-implementer` |
| 로더·검색·prebuild 자동화    | `backend-implementer`  |
| 테스트·정적 내보내기 감사    | `qa-engineer`          |
| 공개 경계·보안·개인정보 정책 | `security-analyst`     |
| 워크플로·배포·운영 Runbook   | `devops-engineer`      |
| 문서·에이전트 거버넌스       | `doc-governor`         |
| 게시본 병합·승격·배포 승인   | 운영자                 |

## Support

### Help

배포 및 브랜치 흐름([문서 안내](./docs/README.md)):

- 브랜치 전략은 실무 축약형("개발은 `feature/*`, 통합은 `dev`, 배포는 `main`", 긴급 수정 `hotfix/*` -> `main` 후 `dev` 역병합, Dependabot은 `dev` 대상)을 따르며, 로컬 Git 훅(`.husky/`)은 `npm ci` 시 크로스플랫폼 `npm run prepare`로 자동 등록됩니다.

1. 모든 PR은 `changes`(4분류 경로 라우팅·비생성 diff 크기 `XS~XL`·최소 리스크 등급·`publication/*` 허용 경로 게이트)와 공통 관문(`commit_and_boundary`: `validate:boundary` 1회, 변경 파일 Prettier `--check`, PR 제목·커밋 범위 Commitlint)을 통과하고 변경 영역에 필요한 작업만 실행합니다.
2. `feature/* -> dev` 통합 PR에서는 Fast Integration Tier(`code`[`lint`·`typecheck`·`validate:public-copy`·`test:unit`·`test:integration`], `content_contracts`[`validate:config-contracts`·`validate:draft-guard:strict`·`validate:content-structure`·`test:contracts`], `documents`[교차 링크 포함])만 `cache: "npm"`으로 실행하고 무거운 정적 빌드·Playwright E2E·`validate-pages-contract.yml`은 실행하지 않습니다.
3. `main` 대상 PR(`dev` 승격, `hotfix/*`, `publication/*`)에서는 사이트·콘텐츠·워크플로 변경 시에만 Release/Promotion Tier(단일 `npm run build`[자동 `prebuild`]·`verify:export`·캐시된 병렬 Playwright E2E + `@axe-core/playwright` WCAG AA)와 `validate`가 실행됩니다. 승격 PR은 `dev`에서 이미 검증된 단위·통합·린트 검사와 `test:contracts`를 다시 실행하지 않으며(초안·콘텐츠 구조 검사는 빌드 전에 다시 실행), `hotfix/*`·`publication/*` PR은 변경 영역의 2번 작업도 함께 실행합니다.
4. 사이트 산출물에 영향이 있는 `main` 병합(또는 승인된 수동 실행) 시 Pages 배포 워크플로가 외부 비밀값 없이 자급자족으로 `npm ci` -> `npm run build`(자동 `prebuild`) -> `npm run verify:export`를 수행하고 `./out`을 GitHub Pages에 배포한 뒤 `smoke_post_deploy`로 라이브 라우트·피드·404·HTML 서명을 검증합니다(문서·거버넌스·테스트 전용 푸시는 `paths-ignore`로 불필요 재배포 생략).

### Related Documentation

- [제품 명세](./PRODUCT.md)
- [디자인 명세](./DESIGN.md)
- [사이트 코드](./src/README.md)
- [문서 안내](./docs/README.md)
- [사이트 자동화](./scripts/README.md)
- [테스트](./tests/README.md)
- [설정 원본](./config/README.md)

```bash
npm run test:workflows
npm run verify:export
```
