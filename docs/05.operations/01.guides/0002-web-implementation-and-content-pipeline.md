---
title: "웹 애플리케이션 구현 및 콘텐츠 파이프라인 가이드"
version: "1.10.9"
type: "operation/guide"
status: "active"
owner: "doc-writer"
updated: "2026-12-30"
artifact_id: "GDE-0002"
layer: "operations"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 웹 애플리케이션 구현 및 콘텐츠 파이프라인 가이드

## 문서 개요

### 목적과 독자

독자 목적: how-to

공개 블로그(`https://buenhyden.github.io/`)의 Next.js App Router 정적 내보내기 애플리케이션(`src/`), 빌드 전 생성 파이프라인(`scripts/`), 타입화된 설정·분류 계약(`config/`), 게시 콘텐츠(`content/`)를 구현하거나 유지보수하는 `frontend-implementer`, `backend-implementer`, `qa-engineer`, `doc-writer` 및 저장소 운영자가 사용합니다.

이 가이드를 따르면 새 라우트, 컴포넌트, 콘텐츠 로더 규칙, 검색·피드·SEO 메타데이터 또는 프로필 화면을 추가·수정할 때 저장소의 정적 내보내기(`output: "export"`, `trailingSlash: true`) 계약과 엄격한 `ko` / `en` 로케일 격리를 깨지 않고 일관되게 구현·검증할 수 있습니다.

- **제품 라우트·SEO/AEO·광고 정책 원본**: [PRODUCT.md](../../../PRODUCT.md)
- **디자인 토큰·타이포그래피·패럴랙스·CLS 계약 원본**: [DESIGN.md](../../../DESIGN.md)
- **디자인 시스템 소비·갱신 절차**: [GDE-0001](./0001-design-system-usage.md)
- **공개 경계·보안·개인정보 규칙**: [POL-0001](../02.policies/0001-public-boundary-and-privacy-policy.md)
- **정적 빌드·GitHub Pages 배포·라이브 스모크 절차**: [RUN-0003](../03.runbooks/0003-deploy.md)

### 책임과 적용 범위

정상 흐름과 문제 해결을 설명합니다. 규칙과 승인은 위에 연결한 원본이 소유합니다.

## 내용 계약

### 입력과 전제

- 저장소 루트에서 Node.js(`.nvmrc`의 판본)와 `npm ci`로 설치된 의존성이 준비되어 있어야 합니다.
- `next.config.ts`는 `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`로 고정되어 있으므로 런타임 서버 기능(동적 API 라우트, 서버 세션, 요청 시 SSR)을 전제로 구현하지 않습니다.
- 로컬 개발 서버는 `npm run dev`(`next dev --turbopack --hostname 127.0.0.1`)로 실행하고, 프로덕션 정적 내보내기는 `npm run build`(`prebuild` 1회 자동 실행 후 `next build --webpack`)로 `./out`을 생성합니다.
- 정적 내보내기 브라우저 회귀 검증(`npm run test:e2e`)을 실행하려면 Playwright Chromium이 설치되어 있어야 합니다.
- `src/`, `config/`, `scripts/`, `tests/` 변경은 실무 축약형 브랜치 전략(`WS-PRC-0004`)에 따라 `feature/*` 브랜치에서 작성해 `dev` 통합 PR → `main` 승격 PR 순서로 반영합니다.
- `content/` 게시본 추가·수정과 `draft: false` 발행 전환, `main` 병합 및 공개 배포는 [승인 정책](../../00.workspace/04.quality/0003-approval.md)의 운영자 명시적 승인이 필요합니다.
- 이 가이드의 명령 목록은 실행 권한이나 배포 승인을 부여하지 않습니다.

### 본문과 규칙

#### Procedure

##### Steps

| Step | Action                                                                                                          | Expected Result                                                                                                                                    | On Failure                                                                                                    |
| ---- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1    | 변경 대상이 속한 라우트·모듈·설정 경계(`src/app/`, `src/components/`, `src/lib/`, `config/`)를 확인한다.        | 단일 소유 경계 안에서만 수정되며, 클라이언트 컴포넌트(`'use client'`)가 `config/taxonomy/`나 Node.js `fs` 모듈을 직접 import하지 않는다.           | 서버/빌드 전용 로직을 `src/lib/content-loader.ts`·`site-data.ts`로 분리하고 직렬화된 props만 넘긴다.          |
| 2    | `npm run prebuild`를 실행해 미디어 매니페스트, 설정 스키마 검증, 정적 SEO·검색 산출물을 최신화한다.             | `src/generated/image-manifest.json`과 `public/{search-index.{ko,en}.json,rss.{ko,en}.xml,feed.xml,sitemap.xml,robots.txt,.nojekyll}`가 재생성된다. | 실패한 스키마 항목(`config/schemas/*.schema.json`)이나 깨진 이미지 경로·초안 플래그를 수정한다.               |
| 3    | 콘텐츠 로더(`content-loader.ts`)·로케일 사전(`src/i18n/`)·SEO(`seo.ts`, `safe-json-ld.ts`) 계약을 반영한다.     | `ko`/`en` 번들, DRP 프로필 폴백, `rehype-sanitize` 정제, 양방향 백링크, 대응 번역 존재 시에만 `hreflang` 출력이 일관되게 유지된다.                 | 로케일 혼입·안전하지 않은 URL 스킴·누락된 `generateStaticParams` 경로를 교정한다.                             |
| 4    | UI 뷰(`src/components/*.tsx`)를 디자인 시스템 프리미티브([GDE-0001](./0001-design-system-usage.md))와 연결한다. | 단일 `<main>`, URL 동기화 아카이브, `?from=` 문맥형 이전/다음 글, 지연 로드 `TravelMaps`·`BlogEditorialAdSlot`, 비수확 연락 채널이 유지된다.       | 뷰포트별 레이아웃·CLS 가드·접근성 이름(`aria-label`)을 점검하고 중복 `<main>`이나 인라인 스크립트를 제거한다. |
| 5    | 변경 범위에 맞는 정적 검사·테스트·정적 내보내기 감사(`verify:export`, `test:e2e`)를 실행해 증적을 확인한다.     | `lint`, `typecheck`, `test:contracts`, `test:unit`, `verify:export`, `test:e2e`가 종료 코드 `0`을 반환한다.                                        | 실패한 테스트 케이스와 `verify:export` 보고 항목을 수정한 뒤 `prebuild`부터 다시 검증한다.                    |

###### 1. Next.js App Router 정적 라우트 맵 (`src/app/`)

모든 공개 라우트는 빌드 시 `generateStaticParams`로 사전 생성되어 `./out/<route>/index.html` 형태로 내보내집니다.

| 파일 경로                                                     | 출력 URL 패턴                                  | 역할 및 주요 연결 뷰                                                                                                                                                                                                            |
| :------------------------------------------------------------ | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/app/layout.tsx`                                          | 루트 HTML 쉘                                   | `<head>` 웹폰트 `<link>`, `viewport.colorScheme="light dark"`, FOUC 방지 인라인 테마 스크립트                                                                                                                                   |
| `src/app/page.tsx`                                            | `/`                                            | 기본 한국어(`ko`) Active-Theme LCP 랜딩 (`HomeLandingView`)                                                                                                                                                                     |
| `src/app/[locale]/layout.tsx`                                 | `/{ko,en}/*` 공통 레이아웃                     | 활성 로케일 사전만 로드(`getDictionary(locale)`), `BlogShell` 마운트                                                                                                                                                            |
| `src/app/[locale]/page.tsx`                                   | `/{ko,en}/`                                    | 3-평면 패럴랙스 히어로, 주제 포털(글이 있는 주제가 셋 이상일 때), 대표 글, 시리즈, 고른 글 여섯 편, 4개 대표 프로젝트 (`HomeLandingView`). 글은 `src/lib/home.ts`가 고르고, `featuredOnHome: true`인 가장 최근 글이 대표 글이다 |
| `src/app/[locale]/archive/page.tsx`                           | `/{ko,en}/archive/`                            | URL 동기화 세 보기(`tab`)와 필터(`topic`, `facet`, `tag`, `sort`, `view`, `q`, `page` via `history.replaceState`, `ArchiveHubView`)                                                                                             |
| `src/app/[locale]/entries/[slug]/page.tsx`                    | `/{ko,en}/entries/[slug]/`                     | DRP 독서 뷰, 폰트 크기 전환, 목차, `?from=` 이전/다음 스트림, 핵심 요약과 주제별 상자(쓴 글만), 같은 주제의 글 두 편, 조건부 `TravelMaps`, 백링크, `BlogEditorialAdSlot`, `GiscusComments` (`EntryReaderView`)                  |
| `src/app/[locale]/pages/about/page.tsx`                       | `/{ko,en}/pages/about/`                        | 저자 소개, 경력 데이터의 `career` 항목으로 만드는 전환점, 비수확 연락 채널 카드(`ProfileViews`, `config/site/author.config.json`)                                                                                               |
| `src/app/[locale]/pages/about/experiences/page.tsx`           | `/{ko,en}/pages/about/experiences/`            | `career \| personal \| study` 트랙 필터 타임라인 (`ProfileViews`)                                                                                                                                                               |
| `src/app/[locale]/pages/projects/page.tsx`                    | `/{ko,en}/pages/projects/`                     | 대표 순위(`featuredRank: 1..4`)와 프로젝트 목록. 거르기(`q`, `domain`, `year`, `visibility`)와 `page`를 주소에 적고 한 쪽에 6개. `year`는 `period`가 끝난 해이며 진행 중이면 `present`(`src/lib/period.ts`)                     |
| `src/app/[locale]/pages/projects/[slug]/page.tsx`             | `/{ko,en}/pages/projects/[slug]/`              | 프로젝트 상세, 외부 링크 바, 양방향 백링크, `SoftwareSourceCode`/`CreativeWork` JSON-LD                                                                                                                                         |
| `src/app/[locale]/pages/about-projects/[legacySlug]/page.tsx` | `/{ko,en}/pages/about-projects/project-1..14/` | 구 `project-1..14` 슬러그에서 의미 슬러그로의 정적 리다이렉트(`noindex, follow`)                                                                                                                                                |
| `src/app/[locale]/pages/skills/page.tsx`                      | `/{ko,en}/pages/skills/`                       | 6개 기술 도메인 및 3단계 스택(`production`, `personal`, `learning`), 카드마다 연결된 프로젝트와 글의 수                                                                                                                         |
| `src/app/[locale]/pages/skills/[slug]/page.tsx`               | `/{ko,en}/pages/skills/[slug]/`                | 도메인 상세 및 연관 프로젝트·게시글 백링크                                                                                                                                                                                      |
| `src/app/[locale]/story/page.tsx`                             | `/{ko,en}/story/`                              | 여섯 장면의 이야기 (`StoryView`). 홈의 링크와 사이트맵으로 열고, 메뉴와 사이트 안의 검색에는 없음                                                                                                                               |
| `src/app/[locale]/privacy/page.tsx`                           | `/{ko,en}/privacy/`                            | 정적 블로그 `localStorage`·외부 서비스·분석과 광고 미사용 고지                                                                                                                                                                  |
| `src/app/not-found.tsx`                                       | `/404.html`                                    | 존재하지 않거나 은퇴한 구 경로 복구 화면 (`NotFoundView`)                                                                                                                                                                       |

###### 2. `prebuild` 3단계 빌드 전 파이프라인 (`scripts/`)

`npm run prebuild`는 다음 3개 스크립트를 순서대로 실행하며, 생성 산출물은 수동 편집하지 않습니다.

1. **미디어 매니페스트 생성 (`npm run build:media` -> `scripts/media/build-content-media.mjs`)**:
   - `public/images/{parallax,thumbnails,content,external,og}/`의 경량 `.avif`/`.webp` 자산을 스캔해 `src/generated/image-manifest.json`을 생성합니다.
   - `aspect`, `src`, `fallbackSrc`, `webpSrcSet`, `avifSrcSet`, `blurDataURL`, `hasAlpha`를 계산해 컴포넌트가 일관된 반응형 미디어 속성을 전달하도록 합니다.
2. **설정·분류·콘텐츠 계약 검증 (`npm run validate:config-contracts` -> `scripts/validate/validate-config-contracts.mjs`)**:
   - `config/site/{site,navigation,author}.config.json`, `config/taxonomy/{topics-and-facets,rendering-profiles,tag-registry}.json` 및 `content/` 프런트매터를 `config/schemas/*.schema.json`(AJV)으로 검증합니다.
   - 스키마 불일치, 미등록 태그, `draft: true` 게시 시도 시 `next build` 전에 즉시 실패합니다.
3. **정적 SEO·피드·검색 색인 생성 (`npm run generate:seo-search` -> `scripts/content/generate-static-seo-and-search.mjs`)**:
   - `trailingSlash: true` 정적 내보내기와 충돌하는 동적 `route.ts` 대신 순수 정적 파일을 `public/`에 생성합니다.
   - 출력 목록: `public/search-index.ko.json`, `public/search-index.en.json`, `public/rss.ko.xml`, `public/rss.en.xml`, `public/feed.xml`, `public/sitemap.xml`, `public/robots.txt`, `public/.nojekyll`.
   - 검색 색인은 문서마다 제목, 요약, 태그, 소제목, 본문을 담습니다. 본문은 글 화면과 같은 해석기로 읽어 주석과 HTML 태그를 빼고, 코드는 글자 그대로 둡니다. 물결표 하나(`2023년 7월~2024년 1월`)는 기간이고, 취소선은 `~~`로만 씁니다. 한 언어의 색인이 gzip 100KB를 넘으면 본문의 앞부분만 담는 방법을 다시 정합니다. `npm run build:ci`는 색인을 다시 만들지 않으므로, 글이나 색인의 모양을 바꾼 뒤에는 `npm run generate:seo-search`를 먼저 실행합니다.
   - 같은 콘텐츠면 어느 컴퓨터에서 만들어도 결과가 같습니다. 피드와 사이트맵은 시간대가 없는 날짜를 UTC로 읽고, 날짜가 없거나 `2026-10-21`, `2026-10-21 09:00:00`, `2026-10-21T09:00:00+09:00` 같은 형식이 아니거나 달력에 없는 날이면 날짜를 생략합니다.

###### 3. 핵심 라이브러리 책임 분리 (`src/lib/`, `src/i18n/`)

| 모듈                                       | 실행 계층     | 책임 및 불변식                                                                                                                                                                                                                                                                                                                                                                               |
| :----------------------------------------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/content-loader.ts`                | 서버·빌드만   | `*.md`(`ko`) / `*.en.md`(`en`) 분리 파싱, `TOPIC_PROFILE_POLICY`(DRP) 폴백, `remark-parse`+`gfm`+`math` -> `rehype-slug` -> 듀얼 테마 `shiki` -> `rehype-katex` -> `rehype-sanitize`(`https:/http:/mailto:` 허용), 양방향 백링크(`entries <-> projects <-> skills <-> experiences`) 계산. `'use client'`에서 import 금지.                                                                    |
| `src/lib/site-data.ts`                     | 서버·빌드만   | React `cache()` 기반 로케일 번들·`image-manifest.json`·`config/site/author.config.json` 접근자. 원시 `config/taxonomy/`·`config/schemas/` JSON을 클라이언트 번들에 포함시키지 않음.                                                                                                                                                                                                          |
| `src/lib/client-search.ts`                 | 클라이언트    | 디자인 시스템의 `core/search`로 활성 로케일 색인에서만 검색합니다. 이 모듈은 색인의 모양(`SEARCH_INDEX_VERSION`)과 동의어 목록(`SEARCH_SYNONYMS`)을 가집니다. 색인의 모양을 바꾸면 버전을 올립니다. 버전이나 언어가 다른 색인은 오류로 다룹니다. 동의어는 발행된 글에 나오는 기술 이름만 넣으며, 한 묶음의 낱말이 서로를 찾는지 단위 테스트가 확인합니다. Node.js 내장 모듈을 쓰지 않습니다. |
| `src/lib/seo.ts`                           | 서버·빌드만   | `metadataBase: https://buenhyden.github.io`, 정규 URL(`canonical`), OG 이미지 폴백(`entry.cover` -> 주제 라이트 카드), 대응 번역 파일 존재 시에만 `alternates.languages`(`ko` <-> `en`) 생성.                                                                                                                                                                                                |
| `src/lib/safe-json-ld.ts`                  | 서버·빌드만   | `BlogPosting`(AEO `abstract`/`keywords` 포함), `CreativeWork`/`SoftwareSourceCode`, `Person`, `BreadcrumbList` 생성 및 `<`, `>`, `&`, U+2028/2029 유니코드 이스케이프.                                                                                                                                                                                                                       |
| `src/lib/streams.ts`                       | 공용 순수함수 | `?from=all` 또는 `?from=<topic>` 쿼리를 해석해 독자 하단의 문맥형 이전/다음 글 스트림을 계산하고, 같은 주제의 최신 글 두 편을 고릅니다.                                                                                                                                                                                                                                                      |
| `src/i18n/{ko,en,get-dictionary,types}.ts` | 공용          | 라우트당 활성 로케일 사전 1개만 로드해 반대 언어 문자열 번들 혼입을 차단.                                                                                                                                                                                                                                                                                                                    |

###### 4. 컴포넌트 경계 및 지연 로드 규칙 (`src/components/`)

- `BlogShell.tsx`: `<CanonicalShell>` + `FloatingNav` 부품 + `<CommandPaletteModal>` + `<SiteFooter businessInfo={undefined} />`를 조합하며 `localStorage` 테마·로케일·최근 검색어 동기화를 소유합니다.
- **글은 정적 HTML만으로 읽을 수 있어야 합니다.** 정적 내보내기는 `useSearchParams()`를 부르는 컴포넌트부터 가장 가까운 `<Suspense>`까지를 비워 둡니다. 그래서 글 화면에서는 주소의 쿼리를 아무것도 그리지 않는 작은 컴포넌트(`EntryReaderView.tsx`의 `ReadFromParam`)에서만 읽고, 그 컴포넌트만 `<Suspense>`로 감쌉니다. `useSearchParams()`를 부르는 화면 전체를 `<Suspense fallback={null}>`로 감싸면 그 화면이 정적 HTML에서 통째로 빠집니다. 이 훅을 부르지 않는 화면의 `<Suspense>`는 해당하지 않습니다. `verify:export`가 글마다 내용이 있는 `h1` 하나와 본문 영역의 글자를 확인합니다.
- 핵심 요약과 주제별 상자는 글 머리말의 선택 항목 `keyPoints`(한 줄에서 세 줄)와 `topicBlock`입니다. `topicBlock`은 디자인 시스템 `TopicBlock`의 종류(`quote`, `field-note`, `concept`, `decision`, `before-after`, `work`)를 따르고, 모양은 `config/schemas/content-entry.schema.json`이 정합니다. 맞지 않으면 `npm run validate:config-contracts`가 실패합니다. 상자의 자리는 `renderSanitizedMarkdown()`이 돌려주는 `firstSectionEnd`로 정합니다. 절은 본문의 `##`이므로, 상자를 쓰는 글은 `#` 제목을 맨 앞에 하나만 두고 `##`로 절을 나눕니다. `concept`, `decision`, `before-after`의 제목은 `h3`이라 `##`이 없는 글에는 쓰지 않습니다.
- 기록 목록의 주제별 거르기는 머리말의 선택 항목 `facet`입니다. 일상은 계절, 학습은 형식, 창작·제작은 제작 단계, 문화는 매체의 ID를 `config/taxonomy/topics-and-facets.json`에서 골라 적고(주제와 목록의 짝은 `src/lib/topic-facets.json`에 있습니다), 여행은 지역 이름을 그 글의 언어로 적습니다. 기술은 `facet` 대신 `techDomain`을 씁니다. 주제와 맞지 않는 값은 `npm run validate:config-contracts`가 실패로 알립니다.
- 경력의 요약은 `content/pages/about/experiences.md`와 `experiences.en.md`의 이력마다 두는 선택 항목 `summary`입니다. 운영자가 쓴 문장만 넣으며, 없으면 자리를 두지 않습니다. 이력은 끝난 해로 묶고(기간은 `2015–2017`, `2018.05–2024.09`, `2024.10–현재`, `2024.10–Present` 형식만 검사를 통과합니다), 검색과 관련 링크는 그 묶음(`#year-2024`)으로 갑니다.
- 주소의 상태를 읽는 `useUrlSyncedFacetState`에는 `Suspense`가 필요 없습니다. 감싸면 큰 화면의 내용이 숨은 상자로 나가 JavaScript 없이는 보이지 않습니다.
- 주소에 검색어를 두는 목록은 `SearchFilterInput`을 `useUrlSyncedFacetState`에 바로 연결합니다. 훅이 주소 변경을 모아 씁니다. 글자마다 `history.replaceState`를 직접 부르지 않습니다. WebKit이 10초에 100번을 넘는 변경을 오류로 막아 페이지가 멈춥니다.
- `EntryReaderView.tsx`: `TravelMaps.tsx`(`@buenhyden/design-system/domains/place`의 `RouteMap` 래퍼)는 `next/dynamic(..., { ssr: false })`로 `waypoints`가 존재하는 글에서만 지연 로드합니다.
- `EditorialAdSlot.tsx`(`BlogEditorialAdSlot`): 고정 `min-height` 컨테이너 안에서 `IntersectionObserver`(`rootMargin: '250px'`)로 `NEXT_PUBLIC_ADSENSE_CLIENT_ID`가 설정되고 방문자가 동의했을 때만 광고를 지연 로드하며, 미설정·미동의·차단 시 시리즈 추천 폴백을 렌더링합니다. 동의와 철회는 `AdConsent.tsx`가 푸터 개인정보 안내 창에서 처리합니다.
- `JsonLdScript.tsx`: 반드시 `serializeSafeJsonLd()` 출력만 `<script type="application/ld+json">`에 삽입합니다.

###### 5. 로컬 개발 및 검증 실행 순서

`npm run build`가 끝나면 `postbuild`가 `out/en/` 문서의 `<html lang>`을 `en`으로 고치며, `verify:export`가 이를 확인합니다. `npm run build`는 npm 라이프사이클 훅으로 `prebuild`를 1회 자동 실행하므로 빌드 직전에 `npm run prebuild`를 중복 호출하지 않습니다(`prebuild`만 단독으로 산출물 갱신할 때만 별도 실행).

```bash
npm run lint
npm run typecheck
npm run validate:public-copy
npm run validate:content-structure
npm run test:unit
npm run test:integration
npm run test:contracts
npm run test:workflows
npm run build
npm run verify:export
npm run test:e2e
```

#### Troubleshooting

##### Symptoms

- **클라이언트 빌드에서 `Module not found: Can't resolve 'fs'` 오류가 발생함**: `'use client'` 컴포넌트가 `src/lib/content-loader.ts` 또는 `src/lib/site-data.ts`의 런타임 값을 import한 경우입니다.
- **정적 내보내기(`next build`) 중 `Page is missing "generateStaticParams()"` 오류가 발생함**: 동적 세그먼트(`[locale]`, `[slug]`, `[legacySlug]`) 라우트에서 모든 정적 파라미터 조합을 반환하지 못했거나 `output: "export"`와 호환되지 않는 동적 기능을 사용한 경우입니다.
- **`npm run validate:config-contracts`가 프런트매터 또는 태그 오류로 중단됨**: `content/` 문서에 `config/taxonomy/tag-registry.json` 미등록 태그가 포함되었거나 필수 필드가 `config/schemas/*.schema.json`과 어긋난 경우입니다.
- **`npm run verify:export`가 깨진 내부 링크 또는 로케일 검색 누출을 보고함**: 링크 대상 경로가 없거나 `public/search-index.{ko,en}.json`이 최신 `content/`와 동기화되지 않은 경우입니다.
- **`npm run verify:export`가 `Entry must serve one h1` 또는 `Entry body is missing`을 보고함**: `found 0`과 본문 누락이 함께 나오면 글 화면이 `useSearchParams()`와 같은 `<Suspense>` 안에 들어가 정적 HTML에서 빠진 경우입니다. `found 0`만 나오면 제목이 비었고, `found 2` 이상이면 페이지에 `h1`이 더 있습니다. 본문 누락만 나오면 글의 본문에 글자가 없거나 본문 컴포넌트가 내용을 정적 HTML에 넣지 않은 경우입니다. 글자 없이 사진만 있는 글도 본문 누락으로 봅니다. 이미지 설명이나 링크 제목에 `<h1>`, `<script>` 같은 태그 이름을 꺾쇠까지 쓰면 정상인 글도 실패할 수 있습니다.
- **검색(`⌘K`)이 최신 수정 글을 찾지 못함**: `content/` 수정 후 `npm run prebuild`(`generate:seo-search`)를 재실행하지 않은 경우입니다.

##### Next Action

1. `src/lib/content-loader.ts`에서 `'use client'`로 넘길 때는 `import type`만 사용하고, 런타임 데이터는 Server Component(`page.tsx`)에서 직렬화된 plain object props로 전달합니다.
2. `content/` 또는 `config/`를 변경했다면 정적 산출물만 빠르게 갱신할 때는 `npm run prebuild`를, 전체 내보내기 검증까지 수행할 때는 `npm run build`(자동 `prebuild` 포함)와 `npm run verify:export`를 실행해 `./out/`을 재검증합니다.
3. 글 검사가 실패했다면 원인에 맞게 고치고, 다시 빌드해 `verify:export`를 실행합니다. 글 화면이 통째로 빠졌다면 쿼리를 읽는 부분만 별도 컴포넌트로 떼어 `<Suspense>` 안에 둡니다. 제목이 비었거나 본문에 글자가 없다면 `content/entries/<slug>/`의 원고를 확인합니다. 원고에 본문이 있는데도 빠졌다면 `ArticleProse`가 정적 HTML에 내용을 넣는지 확인합니다. `h1`이 둘 이상이면 제목이 아닌 쪽을 `h2` 이하로 바꿉니다. 사진만 있는 글에는 설명 문장을 넣고, 이미지 설명과 링크 제목의 태그 이름은 꺾쇠 없이 씁니다.
4. 공개 경계 위반, 초안 혼입, 또는 보안 정제 실패가 확인되면 [POL-0001](../02.policies/0001-public-boundary-and-privacy-policy.md) 기준에 따라 원인을 제거하고, 배포 관련 실패는 [RUN-0003](../03.runbooks/0003-deploy.md)의 중단·복구 절차를 따릅니다.

## 적용과 확인

### 적용 방법

전제를 확인한 뒤 [Steps](#steps)를 순서대로 따르고, 막히면 [Troubleshooting](#troubleshooting)을 봅니다.

### 확인 기준

- `npm run prebuild`가 설정 스키마·태그·초안 검증을 통과하고 `src/generated/image-manifest.json` 및 `public/` 정적 SEO·검색 산출물을 오류 없이 갱신합니다.
- `npm run lint`, `npm run typecheck`, `npm run test:contracts`, `npm run test:unit`, `npm run test:workflows`가 종료 코드 `0`으로 통과합니다.
- `npm run build` 후 `npm run verify:export`가 `./out/`의 `.nojekyll`, `404.html`, 실제 이미지 크기, 내부 링크 무결성, 글마다 정적 HTML의 `h1` 하나와 본문 글자, `ko`/`en` 검색 색인 격리, 안전한 JSON-LD, About 페이지 원시 `mailto:` 부재, 사업·개발 아티팩트 부재를 모두 통과합니다.
- `npm run test:e2e`가 `375px`, `768px`, `1440px` 뷰포트에서 모든 핵심 라우트와 회귀 불변식을 통과합니다.

## 관계와 출처

### 관련 문서

- `defines`: [PRODUCT.md](../../../PRODUCT.md) — 제품 목적, 공개 라우트, SEO/AEO, AdSense 계약 원본
- `defines`: [DESIGN.md](../../../DESIGN.md) — 시각 토큰, 타이포그래피, 패럴랙스, CLS 계약 원본
- `requires`: `PROD-AD-0006` ([Stage 02 아키텍처](../../02.architecture/README.md)) — 컴포넌트·데이터 흐름 및 배포 토폴로지
- `requires`: `REQ-0006` ([Stage 01 요구사항](../../01.requirements/README.md)) — 제품 요구사항 및 수용 기준
- `requires`: [GDE-0001](./0001-design-system-usage.md) — 디자인 시스템 스타일·프리미티브 소비 가이드
- `requires`: [POL-0001](../02.policies/0001-public-boundary-and-privacy-policy.md) — 공개 경계·보안·개인정보 운영 정책
- `operates`: [RUN-0003](../03.runbooks/0003-deploy.md) — 자급자족 정적 빌드·감사·배포 및 라이브 스모크 절차
- `verifies`: [검증 Runbook](../../00.workspace/04.quality/0001-validation.md) — 변경 표면별 로컬 검증 명령

### 외부 근거

외부 자료를 기준으로 삼지 않습니다.
