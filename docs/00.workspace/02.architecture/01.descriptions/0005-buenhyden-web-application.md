---
title: "buenhyden.github.io 웹 애플리케이션·라우팅·디자인 시스템 아키텍처"
version: "1.3.1"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0005"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# buenhyden.github.io 웹 애플리케이션·라우팅·디자인 시스템 아키텍처

## 문서 개요

### 목적과 독자

이 기술서는 실제 구현된 `buenhyden.github.io` 웹 애플리케이션의 상시 기준선 아키텍처(Next.js App Router 정적 라우트 맵, 한·영 이중언어 레이아웃과 i18n 계층, 디자인 시스템 CSS·컴포넌트 합성, 클라이언트 인터랙티브 영역)를 설명합니다. `src/`, `config/site/`, 브라우저 검증을 다루는 유지보수자, `architect`, `frontend-implementer`, `qa-engineer`, 리뷰어를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 `buenhyden.github.io`의 구현된 상시 프런트엔드 아키텍처(`src/app/**`, `src/components/**`, `src/i18n/**`, `src/lib/{archive,client-search,count-text,home,paging,period,series,streams,topics}.ts`)를 소유합니다. 빌드 시점 콘텐츠 로딩, 미디어 매니페스트, SEO·검색 생성, 정적 내보내기 감사는 [WS-AD-0006](0006-buenhyden-content-and-export-pipeline.md)이 소유합니다. 제품 의도와 시각 디자인 규칙은 [`PRODUCT.md`](../../../../PRODUCT.md)와 [`DESIGN.md`](../../../../DESIGN.md)에 유지하며, 아직 구현되지 않은 설계는 해당 [Spec 패키지](../../../03.specs/README.md)의 `design.md`에 둡니다. 이 구조는 `REQ-0006-FR-0002`~`REQ-0006-FR-0006`, `REQ-0006-FR-0011`, `REQ-0006-IF-0002`, `REQ-0006-IF-0003`, `REQ-0006-NFR-0001`에 응답합니다.

## 내용 계약

### 입력과 전제

- 사이트는 런타임 서버 없는 순수 정적 내보내기(`next.config.ts`에서 `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`, `agentRules: false`, `cacheComponents: false`)로 동작합니다.
- 시각 토큰, 테마, 모션, 타이포그래피, 핵심 UI 프리미티브는 `@buenhyden/design-system`과 `@buenhyden/design-tokens`에서 소비합니다(운영 규칙은 [GDE-0001](../../../05.operations/01.guides/0001-design-system-usage.md)).
- 사이트 메타데이터, 저자 링크, Giscus 설정은 `config/site/`의 빌드 시점 JSON SSOT에서 읽습니다. `BlogShell.tsx`는 `src/i18n/`의 라벨로 내비게이션 메뉴를 구성합니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자             | 주요 관심사                                                                          | 웹 애플리케이션 표면                                                                  |
| :--------------------- | :----------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| 독자 (`ko` 및 `en`)    | 빠른 콜드 로드, 라이트·다크 대칭성, 키보드·스크린 리더 접근성, 정확한 `⌘K` 검색·인쇄 | `src/app/[locale]/**`, `BlogShell`, `ArchiveHubView`, `EntryReaderView`               |
| `frontend-implementer` | 디자인 시스템 준수, 중복 유틸리티 CSS 0건, 명확한 컴포넌트 합성, 로케일 카피 SSOT    | `src/app/globals.css`, `src/components/**`, `src/i18n/{ko,en,types}.ts`               |
| `qa-engineer` 및 a11y  | 반응형 동등성(`375/768/1440px`), WCAG 2.1 AA 대비·시맨틱, CLS 및 콘솔 오류 0건       | `tests/unit/*.unit.test.tsx`, `tests/e2e/{static-export,functional-and-a11y}.spec.ts` |
| 디자인 시스템 관리자   | 박스·칩·제목은 패키지에서 소비; 부족한 기능은 로컬 래퍼 대신 업스트림 이슈로 제기    | `src/components/**`, `.oxlintrc.json`, `hy-ds-guard`                                  |

#### 제어 평면 및 시스템 경계

프런트엔드는 빌드 시점에 HTML로 렌더링되고 인터랙티브 영역(테마 전환, 언어 전환, `⌘K` 검색 모달, URL 동기화 아카이브 필터, 광고 동의·지연 로드 광고, Giscus 댓글, 여행 지도, 이야기 스크롤 장면)만 선택적으로 하이드레이션되는 정적 React 19 / Next.js 16 App Router 애플리케이션입니다.

핵심 경계:

- **엄격한 로케일 격리**: 한국어(`/ko/`)와 영어(`/en/`) 라우트는 하나의 타입 사전 계약(`src/i18n/types.ts`, `ko.ts`, `en.ts`)을 공유하며 검색 색인·피드·본문을 언어 간 절대 혼입하지 않습니다.
- **런타임 백엔드·API 부재**: 외부 런타임 상호작용은 선택적 클라이언트 사이드 GitHub Discussions(`GiscusComments`, `config/site/site.config.json` 설정)와 선택적 지연 로드 AdSense 컨테이너(`AdConsent` + CLS 방지용 고정 `min-height` `EditorialAdSlot`)로 제한됩니다.
- **디자인 시스템 준수 경계**: 로컬 컴포넌트는 업스트림 토큰과 프리미티브를 소비합니다. 박스·칩·관련 링크·섹션 제목은 패키지 컴포넌트를 사용하며, 누락된 부품은 임시 오버라이드 대신 `buenhyden/hy.design-system` 업스트림 이슈로 등록합니다.

#### 구성 요소와 인터페이스

##### Route Topology (`src/app/`)

이 지도는 독자가 이동할 수 있는 경로와 이 저장소가 제공하는 페이지를 보여 줍니다. 루트 아래 각 페이지는 로케일마다 하나씩 존재합니다. 사업 사이트는 이 저장소에 라우트·링크·자산이 없으므로 연결선 없이 외부 영역으로만 표시합니다.

<!-- DIAGRAM:START id="site-routing-map" type="architecture"
mermaid:
flowchart TB
  root["Root<br/>/"] ==> home["Localized home<br/>/ko/ and /en/"]
  home ==> archive["Archive<br/>/archive/"]
  home ==> about["Profile and career<br/>/pages/about/"]
  home ==> projects["Projects<br/>/pages/projects/"]
  home ==> skills["Skills<br/>/pages/skills/"]
  home ==> more["Story and privacy<br/>/story/, /privacy/"]
  archive ==> entry["Entry<br/>/entries/[slug]/"]
  subgraph outside["Outside this repository"]
    business["Business site<br/>separate repository"]
  end
-->

![Site tree: the root address opens the Korean home, the localized home leads to the archive, profile, projects, skills, story and privacy pages, the archive leads to entries, and the business site stays outside this repository](../03.diagrams/site-routing-map.svg)

<!-- DIAGRAM:END -->

| 라우트 경로                                    | 진입 파일                                                     | 목적 및 주요 뷰                                                                                                        |
| :--------------------------------------------- | :------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------- |
| `/`                                            | `src/app/page.tsx`                                            | 리다이렉트 없이 한국어 홈을 직접 렌더링하는 루트 주소                                                                  |
| `/[locale]/`                                   | `src/app/[locale]/page.tsx`                                   | 에디토리얼 홈: 2.5D 산등성이 패럴랙스 히어로, 6개 주제 서재, 대표 글, 시리즈, 고른 글, 4개 프로젝트(`HomeLandingView`) |
| `/[locale]/archive/`                           | `src/app/[locale]/archive/page.tsx`                           | 보기·주제·시리즈·태그·검색어·페이지네이션 URL 동기화 아카이브 허브(`ArchiveHubView`, `SeriesIntro`)                    |
| `/[locale]/entries/[slug]/`                    | `src/app/[locale]/entries/[slug]/page.tsx`                    | DRP 독서 뷰, 목차, 코드·수식 본문, 여행 지도, 양방향 백링크, Giscus(`EntryReaderView`)                                 |
| `/[locale]/pages/about/`                       | `src/app/[locale]/pages/about/page.tsx`                       | 저자 프로필 및 연락 채널(원시 `mailto:` 미노출, `ProfileViews`)                                                        |
| `/[locale]/pages/about/experiences/`           | `src/app/[locale]/pages/about/experiences/page.tsx`           | 글·프로젝트와 연결된 경력 타임라인(`ProfileViews`)                                                                     |
| `/[locale]/pages/projects/` 및 `[slug]/`       | `src/app/[locale]/pages/projects/{page,[slug]/page}.tsx`      | 페이지네이션 프로젝트 목록 및 백링크 포함 프로젝트 상세(`ProfileViews`, `ProjectCard`)                                 |
| `/[locale]/pages/about-projects/[legacySlug]/` | `src/app/[locale]/pages/about-projects/[legacySlug]/page.tsx` | 구 프로젝트 슬러그에서 정규 `/pages/projects/[slug]/`로의 호환성 정적 리다이렉트                                       |
| `/[locale]/pages/skills/` 및 `[slug]/`         | `src/app/[locale]/pages/skills/{page,[slug]/page}.tsx`        | 기술 카탈로그 및 양방향 백링크 포함 도메인 상세(`ProfileViews`)                                                        |
| `/[locale]/privacy/`                           | `src/app/[locale]/privacy/page.tsx`                           | 개인정보 고지 및 광고 동의 제어(`AdConsent`)                                                                           |
| `/[locale]/story/`                             | `src/app/[locale]/story/page.tsx`                             | 인터랙티브 2.5D 스크롤 스토리텔링(`StoryView` + `src/generated/story-manifest.json`)                                   |
| `/404.html`                                    | `src/app/not-found.tsx`                                       | 존재하지 않거나 은퇴한 경로의 정적 복구 화면(`NotFoundView`)                                                           |

##### Component & Library Layers (`src/components/`, `src/lib/`, `src/i18n/`)

| 계층                        | 핵심 모듈                                                                                          | 책임                                                                                       |
| :-------------------------- | :------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| 쉘·내비게이션·검색          | `BlogShell.tsx`, `src/lib/client-search.ts`, `src/lib/topics.ts`                                   | 상단 플로팅 내비게이션, 아카이브 팝오버·모바일 드로어, 테마·언어 전환, `⌘K` 동의어 검색    |
| 랜딩·아카이브·카드          | `HomeLandingView.tsx`, `ArchiveHubView.tsx`, `EntryCard.tsx`, `ProjectCard.tsx`, `SeriesIntro.tsx` | 에디토리얼 리듬, 주제 폴백·커버 카드, 빈 서재 위계, URL 동기화 필터링·페이지네이션         |
| 독서 뷰·인터랙티브 임베드   | `EntryReaderView.tsx`, `TravelMaps.tsx`, `GiscusComments.tsx`, `JsonLdScript.tsx`                  | DRP 섹션 레이아웃, 양방향 백링크, SVG 여행 경로 지도, Discussions, 이스케이프된 JSON-LD    |
| 스토리·동의·광고            | `StoryView.tsx`, `AdConsent.tsx`, `EditorialAdSlot.tsx`, `NotFoundView.tsx`                        | 스크롤 스토리, 동의 상태, 고정 높이 예약 광고 컨테이너                                     |
| 도메인 뷰모델 도우미        | `src/lib/{archive,count-text,home,image-variant,paging,period,series,streams,topics}.ts`           | 순수 정렬·필터링·페이지네이션·반응형 이미지 선택·로케일별 개수 서식                        |
| 스타일 및 타이포그래피 계약 | `src/app/globals.css`, `src/app/design-system.txt`, `src/app/layout.tsx`                           | 디자인 토큰 테마 CSS, Tailwind v4 `@source` 트리 셰이킹, 페인트 전 테마 부트스트랩, 웹폰트 |

모든 계층은 빌드 시점에 HTML로 렌더링되며, 이후 브라우저에서 독자와 상호작용하는 부분만 하이드레이션됩니다. 알 수 없거나 은퇴한 주소는 정적 `404.html`을 반환합니다.

<!-- DIAGRAM:START id="web-application-layers" type="architecture"
mermaid:
flowchart TB
  system["Design system<br/>tokens, components"] ==> styles["Theme styles<br/>globals.css"]
  styles ==> shell["App shell<br/>layouts, BlogShell"]
  settings["Site settings<br/>config/site/"] ==> shell
  shell ==> pages["Static pages<br/>src/app/[locale]/"]
  data["Site data<br/>site-data.ts, i18n/"] ==> pages
  pages ==> search["Search and archive<br/>palette, URL filters"]
  pages ==> reader["Entry reader<br/>maps, comments"]
  pages ==> story["Story and ads<br/>scroll scenes, consent"]
-->

![The design system gives the theme styles, which with the site settings form the app shell; the static pages take the shell and the site data and carry three groups of interactive parts](../03.diagrams/web-application-layers.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `next.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/[locale]/**`, `src/components/**`와 대조 확인했습니다.

#### 실행·수명주기 관점

1. **페인트 전 부트스트랩(Pre-paint bootstrap)**: `RootLayout`이 첫 페인트 전에 `createThemeBootstrapScript`(`buenhyden-spatial-theme`, 스킨 `blog`)와 `READER_MOVED_SCRIPT`를 주입해 라이트·다크 깜빡임과 React 19 메타 하이드레이션 경고를 방지합니다.
2. **정적 라우트 렌더링(Static route rendering)**: `next build --webpack` 중 Next.js가 로케일(`ko`, `en`)과 슬러그별로 `generateStaticParams`를 호출해 `./out/` 아래 독립 HTML과 정적 청크를 생성합니다.
3. **클라이언트 하이드레이션 및 검색(Client hydration & search)**: 사용자 상호작용 시 `BlogShell`이 `/search-index.{locale}.json`을 지연 로드해 `⌘K` 가중치·동의어 검색을 수행하고, `ArchiveHubView`는 공유 가능한 정적 링크를 위해 필터 패싯을 URL 쿼리 파라미터와 직접 동기화합니다.
4. **CSS 트리 셰이킹 동기화(CSS tree-shaking sync)**: 컴포넌트가 `@buenhyden/design-system` import를 추가·제거할 때마다 `npm run ds:css`로 `src/app/design-system.txt`를 재생성하며, 목록이 어긋나면 `npm run lint`(`hy-ds-css ... --check`)가 실패합니다.

#### 품질 속성 및 제약

- **디자인 시스템 거버넌스**: `npm run lint`(`@buenhyden/design-system/eslint-plugin` 포함 `oxlint`, `hy-ds-guard --platform web`, `hy-ds-css src/app/design-system.txt src --check`)로 정적 강제합니다.
- **접근성(WCAG 2.1 AA)**: Playwright + `@axe-core/playwright`(`tests/e2e/functional-and-a11y.spec.ts`)로 `375px`, `768px`, `1440px` 뷰포트의 라이트·다크 모드에서 단일 `<main>`, 키보드 조작 가능한 드롭다운·모달, 인쇄 레이아웃을 검증합니다.
- **Zero-CLS 미디어 및 광고 슬롯**: 이미지 비율은 `src/generated/image-manifest.json`에서 공급하고, 선택적 광고 슬롯은 `IntersectionObserver` 로드 전 고정 `min-height` 컨테이너를 예약합니다.
- **번들 위생**: 빌드 시점 JSON 스키마와 원시 분류 설정은 서버·빌드 모듈(`src/lib/site-data.ts`)에 머물며 클라이언트 JS 번들에 포함되지 않습니다. CSS 번들 크기는 `@source "./design-system.txt"`로 제한합니다.

##### Decisions in force

| 결정                                                     | 사유                                                                                                                                         | 기각 대안                             | 재검토 시점                                       |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------ | :------------------------------------------------ |
| 디자인 시스템을 GitHub Packages에서 정확한 판본으로 설치 | 사용 판본이 명시적이며 업스트림 빌드 산출물을 이 저장소에 복제하지 않음. 대신 빌드가 레지스트리에 의존하며 포크 설치·Dependabot 자동 PR 불가 | 이 저장소에 빌드된 패키지 사본을 보관 | 패키지가 공개되거나 레지스트리가 릴리스를 막을 때 |

## 적용과 확인

### 적용 방법

라우트를 추가하거나 내비게이션·아카이브 패싯을 바꾸거나 디자인 시스템 스타일 import를 수정하거나 새 클라이언트 컴포넌트를 추가하기 전에 이 기술서를 확인합니다. 시각·제품 의도 변경은 [`DESIGN.md`](../../../../DESIGN.md)와 [`PRODUCT.md`](../../../../PRODUCT.md)에 기록하고 `src/app/design-system.txt`는 `npm run ds:css`로 동기화합니다.

### 확인 기준

```bash
npm run ds:css
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
```

## 관계와 출처

### 관련 문서

- `requires`: [`PRODUCT.md`](../../../../PRODUCT.md) — 상시 제품 목적, 라우트, SEO, AdSense 계약 소유.
- `requires`: [`DESIGN.md`](../../../../DESIGN.md) — 시각 정체성, 타이포그래피, 2.5D 패럴랙스, 라이트·다크 디자인 계약 소유.
- `requires`: [에디토리얼 노트북 제품 요구사항](../../../01.requirements/0006-full-blog-redesign-ia.md) — 상시 제품 요구사항(`REQ-0006`) 소유.
- `designs`: [글 주소 및 은퇴 주소 결정](../02.decisions/0005-entry-and-retired-addresses.md) — 주소에 주제를 넣지 않는 이유와 은퇴 주소 404 반환 근거 기록.
- `operates`: [디자인 시스템 활용 가이드](../../../05.operations/01.guides/0001-design-system-usage.md) — 일상 `@buenhyden/design-system` 채택 및 가드 검사 절차 소유.
- `related`: [buenhyden.github.io 빌드 시점 콘텐츠·미디어·SEO·정적 내보내기 파이프라인](0006-buenhyden-content-and-export-pipeline.md) — 이 UI에 데이터를 공급하는 빌드 파이프라인 상세.
- `related`: [워크스페이스 제어 평면 및 저장소 토폴로지 아키텍처](0001-workspace-control-plane.md) — 6계층 토폴로지 내 `src/`와 `config/` 위치.

### 외부 근거

이 애플리케이션 아키텍처를 대체하는 외부 표준은 없으며, 런타임 불변식은 `tests/unit/`, `tests/e2e/`, `.oxlintrc.json`으로 검증합니다.
