---
title: "디자인 시스템 활용 및 운영 가이드"
version: "1.16.14"
type: "operation/guide"
status: "active"
owner: "doc-writer"
updated: "2026-12-30"
artifact_id: "GDE-0001"
layer: "operations"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 디자인 시스템 활용 및 운영 가이드

## 문서 개요

### 목적과 독자

독자 목적: how-to

공개 블로그(`https://buenhyden.github.io/`)에서 GitHub Packages의 `@buenhyden/design-system`을 활용해 새 화면을 구현하거나 기존 UI·스타일·패럴랙스·테마 동작을 수정·갱신하는 `frontend-implementer`, `devops-engineer`, `doc-writer` 및 저장소 운영자가 사용합니다.

이 가이드를 따르면 소비 앱(`src/`)이 중복 CSS 없이 `@buenhyden/design-system`의 스타일시트, 웹폰트, 테마·`color-scheme`, 단일 랜드마크, 3-평면 패럴랙스, 반응형 컴포넌트 계약을 일관되게 소비하고 업스트림 갱신 시 회귀 없이 검증할 수 있습니다.

- **시각 토큰·타이포그래피·CLS 계약 원본**: [DESIGN.md](../../../DESIGN.md)
- **제품 라우트·SEO/AEO·광고 정책 원본**: [PRODUCT.md](../../../PRODUCT.md)
- **정적 빌드 및 GitHub Pages 배포 실행 절차**: [RUN-0003](../03.runbooks/0003-deploy.md)
- **원격 병합·배포·보호 설정 승인 경계**: [승인 정책](../../00.workspace/04.quality/0003-approval.md)

### 책임과 적용 범위

정상 흐름과 문제 해결을 설명합니다. 규칙과 승인은 위에 연결한 원본이 소유합니다.

## 내용 계약

### 입력과 전제

- 저장소 루트에서 Node.js(`.nvmrc`의 판본)와 설치된 의존성(`npm ci`)이 준비되어 있어야 합니다.
- 패키지 연결: 루트 `package.json`이 `@buenhyden/design-system`과 `@buenhyden/design-tokens`를 같은 버전(`3.18.0`)으로 고정합니다. `.npmrc`는 `@buenhyden` 범위를 GitHub Packages로 보냅니다.
- 설치 토큰: 로컬에서는 `read:packages` 권한만 가진 개인 토큰(classic)이 필요합니다. 등록과 설치는 아래 [로컬 설치 절차](#7-로컬-설치-절차)를 따릅니다. 저장소에는 넣지 않습니다. CI는 실행마다 발급되는 `github.token`을 쓰므로 secret 등록이 필요 없습니다. 두 패키지의 설정(Manage Actions access)에 이 저장소의 읽기 권한이 있어야 합니다.
- 외부 포크의 PR은 비공개 패키지를 설치할 수 없어 CI가 실패합니다. 운영자가 내용을 검토한 뒤 저장소 안의 브랜치로 옮겨 실행합니다.
- 스타일 진입점: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/BlogShell.tsx`가 현재 소비 경계입니다.
- `src/`와 `tests/` 수정은 승인된 기능 작업 범위(`feature/*` → `dev`) 안에서 수행하며, 패키지 자체의 수정은 디자인 시스템 원본 저장소에서 하고 새 버전으로 받습니다.
- `main` 병합과 배포, 보호 설정 변경은 [승인 정책](../../00.workspace/04.quality/0003-approval.md)의 운영자 명시적 승인이 필요합니다.
- 이 가이드의 명령 목록은 실행 권한이나 배포 승인을 부여하지 않습니다.

### 본문과 규칙

#### Procedure

##### Steps

| Step | Action                                                                                                                                             | Expected Result                                                                                                                                                            | On Failure                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1    | `src/app/globals.css`의 스타일시트 import 순서와 `@source` 선언을 확인한다.                                                                        | `optical-typography.css`, `tailwindcss`, `tailwind-theme.css`, `themes/blog.css`, `site-base.css`, `parallax-motion.css`, `prose.css`, `print-reader.css`가 모두 로드된다. | 누락된 스타일시트를 복구하고 수동 중복 `@theme inline`·prose·패럴랙스 CSS를 제거한다.                 |
| 2    | `src/app/layout.tsx`의 `@buenhyden/design-system/core/{fonts,theme-bootstrap}` 기반 웹폰트·초기 스크립트와 `viewport.colorScheme` 선언을 확인한다. | `MaruBuri`·`Pretendard Variable`·`Newsreader`·`JetBrains Mono`가 로드되고 `<meta name="color-scheme">`가 단일 출력된다.                                                    | 글꼴 상수·`createThemeBootstrapScript`와 `viewport` 설정을 맞춘다.                                    |
| 3    | `src/components/BlogShell.tsx`의 `NextDesignSystemAdapter`·`WebThemeProvider`·쉘 랜드마크를 확인한다.                                              | 패키지의 `NextDesignSystemAdapter`가 링크를 연결하고 `<CanonicalShell>` 내부 단일 `<main id="main-content">` 및 OS·탭·오프스크린 썸네일 동기화가 유지된다.                 | 중복 `<main>`을 `<div>`로 교체하고 `storageKey`/`followSystem`/`syncColorSchemeMeta` 옵션을 복구한다. |
| 4    | `HomeLandingView`·`ArchiveHubView`·`EntryReaderView`·`ProfileViews`에서 디자인 시스템 프리미티브를 연결한다.                                       | 3-평면 반대방향 시차, 모바일 `<= 639px` 캐러셀 비-잘림, `DRP` 프로필, `businessInfo` 미노출이 유지된다.                                                                    | 컴포넌트 props와 스타일시트 import 순서를 점검하고 중복 장식 요소를 제거한다.                         |
| 5    | 디자인 시스템 버전 갱신 또는 소비 코드 변경 후 로컬·브라우저 회귀 검증을 실행한다.                                                                 | `lint`, `typecheck`, `test:contracts`, `test:unit`, `test:workflows`, `verify:export`, `test:e2e`가 종료 코드 `0`이다.                                                     | 실패한 테스트와 뷰포트 캡처를 확인해 원인을 수정한 뒤 다시 실행한다.                                  |

###### 1. 스타일시트 마운트 순서 (`src/app/globals.css`)

`@buenhyden/design-system`의 공개 스타일 export는 `src/app/globals.css`에서 아래 순서로 마운트하며, `npm run ds:css`(`hy-ds-css src/app/design-system.txt src`)가 생성한 `@source "./design-system.txt";`로 실제 import한 패키지 컴포넌트의 유틸리티 클래스만 스캔합니다.

```css
@import "@buenhyden/design-tokens/css/optical-typography.css";
@import "tailwindcss";
@plugin "@tailwindcss/typography";
@import "katex/dist/katex.min.css";
@import "@buenhyden/design-tokens/css/tailwind-theme.css";
@import "@buenhyden/design-tokens/css/themes/blog.css";
@import "@buenhyden/design-system/styles/site-base.css";
@import "@buenhyden/design-system/styles/parallax-motion.css";
@import "@buenhyden/design-system/styles/prose.css";
@import "@buenhyden/design-system/styles/print-reader.css";

@source "./design-system.txt";
```

- **역할 분리**: Tailwind v4 `@theme inline`·`@custom-variant dark`는 `tailwind-theme.css`가, 기본 3-평면 반대방향 포인터 시차(`.ds-plane`)·인라인 스크롤 그림자(`.nb-scroll-fade-right`)·네이티브 `<dialog>`/`popover` 전환·`prefers-reduced-motion` 가드는 `parallax-motion.css`가, 페이지 기본값(배경·글자색, 글꼴, 한국어 줄바꿈, `:focus-visible`, `overflow-x: clip`, `scroll-padding-top`)은 `site-base.css`가, 본문 산문·`[data-reader-size]`·Shiki 이중 테마·한국어 줄바꿈·표 가로 스크롤 규칙은 `prose.css`가 소유합니다. `src/app/globals.css`에는 import만 두고 사이트 고유 규칙을 쓰지 않습니다.
- **분리 스킨 금지**: `@buenhyden/design-tokens/css/themes/business.css`와 `service.css`는 이 공개 블로그 저장소에서 import하지 않습니다.

###### 2. 웹폰트 로딩 계약 (`src/app/layout.tsx`, `src/app/globals.css`)

`optical-typography.css`는 CSS `@import` 네트워크 폭포수를 피하기 위해 폰트 파일을 직접 내려받지 않으므로, `src/app/layout.tsx`가 서버 안전 모듈 `@buenhyden/design-system/core/fonts`에서 검증된 프리커넥트·스타일시트 상수를 가져와 `<head>`에 선언합니다.

- `MARUBURI_FONT_FACE_CSS`: Naver WOFF2 `@font-face` (`font-weight: 400 / 600`, `font-display: swap` → `MaruBuri-{Regular,SemiBold}.woff2`, `preconnect` 포함)
- `PRETENDARD_CDN_STYLESHEET_URL`: `Pretendard Variable` dynamic subset 본문·UI(`--font-sans`). `integrity={PRETENDARD_CDN_STYLESHEET_INTEGRITY}`와 `crossOrigin="anonymous"`를 함께 넣어, 파일이 바뀌면 브라우저가 거부하게 합니다. 해시를 사이트에 직접 적지 않습니다.
- `LATIN_MONO_CDN_STYLESHEET_URL`: `Newsreader` · `JetBrains Mono` 라틴 광학 세리프 및 코드/고정폭 메타(`--font-mono`)

###### 3. 테마 · 라우터 어댑터 · `color-scheme` 동기화 (`src/app/layout.tsx`, `src/components/BlogShell.tsx`)

- `src/app/layout.tsx`는 `export const viewport: Viewport`에 `colorScheme: "light dark"`를 선언하고 수동 `<meta name="color-scheme">` 태그를 중복 작성하지 않습니다.
- 초기 페인트 전 FOUC 방지 인라인 스크립트는 `createThemeBootstrapScript({ storageKey: "buenhyden-spatial-theme", skin: "blog" })`로 생성하여 `data-color-mode`, `data-skin`, `documentElement.style.colorScheme`만 선반영합니다(하이드레이션 전 `<meta name="color-scheme">`를 변형하지 않아 React 19 `#418` 오류를 방지합니다).
- `BlogShell.tsx`는 루트에 `@buenhyden/design-system/adapters/next`의 `<NextDesignSystemAdapter>`를 감싸 내부 링크를 Next.js `Link`로 연결해 페이지를 다시 불러오지 않고 이동하게 하고(프리페칭은 `prefetch`를 넘긴 링크만 하며, 정적 파일 `.xml`/`.json` 등은 네이티브 `<a>` 자동 폴백), `<WebThemeProvider defaultTheme="light" skin="blog" storageKey="buenhyden-spatial-theme" followSystem syncColorSchemeMeta warmOppositeLayersOnToggle>`에 OS `matchMedia`·크로스탭 `storage`·단일 `<meta name="color-scheme">`·오프스크린 반대 테마 워밍을 일괄 위임합니다.

###### 4. 핵심 프리미티브 활용 규칙

| 프리미티브                                                      | 소비 위치                                                                   | 지켜야 할 계약                                                                                                                                                                                                         |
| :-------------------------------------------------------------- | :-------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CanonicalShell`                                                | `src/components/BlogShell.tsx`                                              | 내부에 `<main id="main-content" tabIndex={-1}>`를 이미 렌더링하므로 자식으로 `<main>`을 중첩하지 않고 `<div>`를 사용한다.                                                                                              |
| `FloatingNav` + `CommandPaletteModal`                           | `src/components/BlogShell.tsx`                                              | 3-Zone 헤더(`기록 ▾`, `소개 ▾`, `🔍 ⌘K`, `KO/EN`, `☀️/🌙`), 독서 진행률 헤어라인(`FloatingNavReadingHairline`, `progress` 없이), 검색 입력 `aria-label` 접근성 이름을 유지한다.                                        |
| `WindowParallaxHero`                                            | `src/components/HomeLandingView.tsx`                                        | `planes.{horizon,midplane,foreground}`에 낮/밤 쌍(`01~06`)을 연결하고, 장식적 eyebrow·하단 메타 스트립·스크롤 큐는 생략한다.                                                                                           |
| `PortalWindowCarousel`                                          | `src/components/HomeLandingView.tsx`                                        | 글이 있는 주제가 셋 이상일 때 그 주제의 낮/밤 쌍(`07~14`, `35~38`)을 연결하며, `<= 639px` 모바일에서는 좌우 화살표를 숨기고 카드 폭 `min(17.5rem, 86%)` 스냅 스크롤로 잘림을 막는다.                                   |
| `ArchiveCard`                                                   | `EntryCard`, `ProjectCard`, `ProfileViews` (`SkillsHubView`)                | 모든 글·프로젝트·보유 기술 카드는 `ArchiveCard` 컴파운드 프리미티브를 사용한다. 아카이브·대표 글은 `cover`가 없으면 주제 낮/밤 사진을 표시하고, 홈 `'골라 읽는 기록'`은 `cover` 없는 글을 텍스트 중심 카드로 표시한다. |
| `SubpageParallaxStage`                                          | `ArchiveHubView`, `EntryReaderView`, `ProfileViews`                         | `src/generated/image-manifest.json`의 `.avif`/`.webp` 변형을 `toVariant()`로 전달하고 `DRP` 프로필과 `?from=` 컨텍스트를 유지한다.                                                                                     |
| `ReadingToolbar` · `ArticleProse`                               | `ReadingToolbar`는 `EntryReaderView`, `ArticleProse`는 `ProfileViews`에서도 | 글자 크기·링크 복사 도구와 마크다운 본문을 맡는다. 정제한 HTML만 `html`로 넘기고, 화면 문구는 `src/i18n`의 `reader`·`prose`에서 넘긴다.                                                                                |
| `EditorialCallout` · `TopicBlock`                               | `EntryReaderView`                                                           | 글 머리말의 `keyPoints`와 `topicBlock`을 그대로 넘긴다. 상자를 직접 만들지 않는다.                                                                                                                                     |
| `SectionSubNav` · `ActionButton` · `CheckboxField` · `RouteMap` | `ProfileViews`, `TravelMaps`, `SeriesIntro`, `AdConsent`                    | 직접 만든 `<button>`·`<input>`·커스텀 `<svg>` 지도를 쓰지 않고 패키지 프리미티브를 사용한다.                                                                                                                           |
| `ParallaxStory`                                                 | `StoryView`                                                                 | 장면의 이미지, 초점과 문구만 넘긴다. 움직임과 정지 화면은 컴포넌트가 맡는다.                                                                                                                                           |
| `PaginationNav` · `SeriesDigestBox`                             | `ArchiveHubView`, `EntryReaderView`                                         | 쪽 번호는 주소의 `page`에 두고 `pageOf()`로 범위를 맞춘다. 시리즈는 발행된 글만 `1/4`로 센다.                                                                                                                          |
| `SiteFooter`                                                    | `src/components/BlogShell.tsx`                                              | 개인 블로그 경계 유지를 위해 `businessInfo={undefined}`를 유지한다.                                                                                                                                                    |

로컬 경계 어댑터와 업스트림 승격 추적(`buenhyden/hy.design-system`):

- `src/components/SurfacePrimitives.tsx`(`SurfacePanel`, `MetaChip`, `LinkChip`)와 `src/components/RelatedLinks.tsx`는 업스트림 디자인 시스템에 정식 프리미티브가 추가되기 전까지 중복 스타일을 한곳에 모으는 얇은 어댑터입니다.
- 업스트림 추적 이슈: `buenhyden/hy.design-system#226`(토큰·`SurfacePanel`), `#227`(`MetaChip`·`LinkChip`·`RelatedLinkList`), `#228`(`SectionHeader`·`CompanionPanel`), `#229`(`UnifiedArchiveCard`·`FloatingNavMenuHeading/Item`·`EmptyStatePanel` API 보완). 해당 릴리스를 올릴 때 6절 6단계 절차에 따라 로컬 어댑터를 패키지 import로 치환합니다.

이야기 페이지(`/[locale]/story/`)를 고칠 때는 다음을 따릅니다.

- 문구는 `src/i18n`의 `story`, 장면의 순서와 초점은 `src/components/StoryView.tsx`에서 고칩니다.
- 이미지는 비공개 저장소 `hy.design-system`에서 변환한 `.avif`/`.webp`만 `public/images/parallax/story/`에 복사하고, 함께 나온 목록의 주소를 `/images/parallax/story/`로 바꿔 `src/generated/story-manifest.json`에 둡니다. 무손실 원본과 생성 프롬프트는 이 저장소에 넣지 않습니다. 폴더와 목록이 다르면 `story-media.unit.test.ts`가 실패합니다.
- 글자의 대비는 `?p=`로 장면을 고정해 잽니다. `tests/e2e/story-and-series.spec.ts`가 여섯 장면을 두 언어, 낮과 밤, 여섯 화면 크기에서 확인하고, 모션 감소 화면은 768x954의 낮에서 확인합니다. 휴대폰을 가로로 든 낮은 화면은 568x320, 812x375, 932x430의 밤에서 확인합니다.
- 글의 자리는 `ParallaxStory`가 정합니다. 세로 화면에서는 휴대폰과 태블릿 모두 위쪽이며, 가운데에 두는 마지막 장면 말고는 왼쪽에서 시작합니다. 글이 그림의 물체에 걸리면 `StoryView`에서 그 장면의 초점을 옮기고, 모션 감소 화면도 함께 확인합니다.

###### 5. 구현 규칙 검사 (`hy-ds-guard`)

`npm run lint`는 `@buenhyden/design-system/eslint-plugin`을 포함한 ESLint, `hy-ds-guard --platform web`, `hy-ds-css src/app/design-system.txt src --check`를 순서대로 실행합니다. 이 검사기는 직접 만든 컨트롤, 고정 색상, `w-[37px]` 같은 임의 크기 값, 다른 UI 키트를 거부하며, 패키지 컴포넌트 import가 바뀌었을 때 `npm run ds:css` 재생성을 요구합니다. 위반이 나오면 예외를 만들지 말고 패키지의 컴포넌트나 토큰 유틸리티(`max-w-reading`, `min-h-page`, `min-h-ad-slot` 등)로 바꿉니다. 검사기가 보지 않는 명암비는 E2E의 axe 검사가 정해진 경로에서 확인합니다.

사이트가 직접 넣는 작은 글자는 `text-ink`, `text-ink-secondary`, `text-ink-muted`를 씁니다. 강조색과 분류색은 라이트 모드에서 4.5:1에 못 미치는 값이 있어 아이콘, 테두리, 옅은 배경에만 씁니다.

본문 링크는 3.2.0부터 `prose.css`가 글자에 본문색을, 밑줄에만 분류색을 씁니다. 그래서 axe의 명암비 검사에 본문 링크의 예외가 없습니다.

패키지 부품의 라벨 prop(`label`, `ariaLabel` 등)은 넘기지 않으면 영어 기본값이 나옵니다. 타입 검사와 `hy-ds-guard`는 이를 알려 주지 않으므로, 부품을 쓸 때 라벨 prop을 확인하고 `src/i18n`의 번역한 값을 넘깁니다. 입력하거나 펼쳐야 나오는 상태의 라벨도 확인합니다. E2E는 한국어 홈(낮과 밤), 아카이브(검색어를 넣은 상태), 프로젝트 목록과 상세 하나, 글 하나에서 한글이 없는 이름을 찾으면 실패합니다. 다른 화면과 본문 글자는 정해 둔 라벨만 보므로 직접 확인합니다. 예외는 하나입니다. 코드 블록의 이름은 `python` 같은 언어 이름이라 검사하지 않습니다.

###### 6. 디자인 시스템 버전 갱신 절차

갱신 시기는 [유지보수 정책](../../00.workspace/06.maintenance/0001-maintenance.md), 필요한 기록과 Spec이 필요한 경우는 [SDLC](../../00.workspace/03.process/0001-sdlc.md), 검사는 [품질 정책](../../00.workspace/04.quality/0002-quality.md)이 정합니다. 이 절은 그 기준을 실행하는 순서를 다룹니다.

1. 실행 중인 개발 서버를 끕니다. 나중에 비교할 수 있게 `npm run build`를 실행해 8번의 명령으로 JS와 CSS의 전체 크기를 적어 두고, `package.json`과 `package-lock.json`을 `.workspace/`에, 두 패키지를 지금 버전(A.B.C) 이름의 새 폴더에 복사합니다: `cp -r node_modules/@buenhyden .workspace/ds-A.B.C`. 그다음 두 패키지를 같은 버전으로 올립니다: `npm install --save-exact --ignore-scripts @buenhyden/design-tokens@X.Y.Z @buenhyden/design-system@X.Y.Z`. 주 버전이 바뀌면 `node_modules/@buenhyden/design-system/dist/ai-context/MIGRATION_NOTES.json`을 먼저 확인합니다. Dependabot은 이 비공개 패키지를 갱신하지 않습니다. 새 버전이 나오면 `design-system-release.yml`이 업데이트 이슈를 엽니다.
2. `git diff package-lock.json`을 확인합니다. 직접 올리는 것은 두 패키지뿐이어야 합니다. 두 패키지의 `peerDependencies`가 바뀌면 다른 항목의 `dev`, `optional`, `peer` 같은 표시도 바뀔 수 있으며, 이는 정상입니다. 새 버전의 `dependencies`에 새로 생기거나 바뀐 패키지도 정상이지만, 유지보수 정책의 대기 기간이 그대로 적용됩니다. 그 기간이 지나지 않았으면 갱신을 미룹니다. 그 밖의 변경이 있으면 커밋하지 말고 원인을 찾습니다.
3. 새 패키지의 코드를 실행하기 전에 배포본을 확인합니다. 하나라도 설명할 수 없으면 멈추고 `hy.design-system`의 릴리스를 확인합니다. 이 단계나 2번에서 멈추거나 미룰 때는 `package.json`과 `package-lock.json`을 복사해 둔 것으로 되돌리고 `npm ci`를 실행해, 확인하지 않은 패키지가 남지 않게 합니다.
   - `gh release view vX.Y.Z -R buenhyden/hy.design-system`의 버전, 작성자, 날짜를 운영자에게 보여 주고 직접 낸 릴리스가 맞는지 확인받습니다.
   - 릴리스에 첨부된 두 `.tgz`의 해시가 `package-lock.json`의 `integrity`와 같은지 비교합니다. 받은 파일은 비교에만 쓰고 설치하지 않습니다.

     ```bash
     gh release download vX.Y.Z -R buenhyden/hy.design-system -p '*.tgz' -D .workspace/ds-release-X.Y.Z
     for f in .workspace/ds-release-X.Y.Z/*.tgz; do echo "$f sha512-$(openssl dgst -sha512 -binary "$f" | base64 -w0)"; done
     ```

   - `diff -r .workspace/ds-A.B.C node_modules/@buenhyden`으로 이전 버전과 비교합니다. `package.json`의 `scripts`, `dependencies`, `bin`과 `bin/` 폴더의 변경은 모두 읽고, `dist`에서는 릴리스 노트로 설명되지 않는 파일과 외부 주소로 보내는 요청을 찾습니다.
4. `npm ci`를 실행하고 `.next/cache/webpack` 폴더를 지웁니다. 이전 버전의 캐시가 남으면 `next build --webpack`이 `WasmHash` 오류로 멈출 수 있습니다.
5. 릴리스 노트를 읽고, 설치된 `dist`의 모든 `.d.ts` 파일에서 이름이 `Label`이나 `Labels`로 끝나는 prop의 목록을 1번에서 복사해 둔 것과 비교합니다. 파일 이름에 버전마다 바뀌는 해시가 있어 파일끼리 짝짓지 않고 전체 목록을 비교합니다. 사이트가 쓰는 부품에 새로 생긴 것은 `src/i18n`에서 넘깁니다(위 5절).
6. 저장소에서 이전 버전 번호, 그리고 새 버전이 해결한 `buenhyden/hy.design-system` 이슈 번호와 예외 설명을 검색해 `DESIGN.md`, 실행 환경 정책, 이 가이드를 고칩니다. `CHANGELOG.md`와 `docs/03.specs`의 기록은 그대로 둡니다.
7. 아래 검증 명령을 실행해 스타일·타입·정적 export·브라우저 회귀가 없는지 확인합니다(`npm run build`가 `prebuild`를 1회 자동 실행합니다).

```bash
npm run lint
npm run typecheck
npm run test:contracts
npm run test:unit
npm run test:workflows
npm run build
npm run verify:export
npm run test:e2e
```

8. `node scripts/test/serve-static-out.mjs`로 새 빌드(`out/`)를 `http://127.0.0.1:3000`에 띄워 운영 사이트와 비교합니다. 적어도 홈, 아카이브, 글 하나를 375px과 1440px에서 보고, 릴리스 노트가 바뀌었다고 한 화면도 봅니다. JS와 CSS의 전체 크기를 다시 재어 1번의 값과 비교합니다.

   ```bash
   find out/_next/static \( -name '*.js' -o -name '*.css' \) -exec cat {} + | wc -c
   ```

9. PR 본문에 바뀐 화면과 동작, 지운 우회 코드, 남긴 우회 코드와 이유, 배포본 확인 결과, 갱신 전후의 크기를 적습니다. 변경은 `feature/*` 브랜치에서 `dev` 통합 PR → `main` 승격 PR 순서로 반영합니다(배포 확인은 [RUN-0003](../03.runbooks/0003-deploy.md) 참조).

###### 7. 로컬 설치 절차

패키지는 GitHub Packages 레지스트리에서 `npm ci`로만 받습니다. 릴리스 파일을 직접 풀거나 `package-lock.json`을 손으로 고치지 않습니다. 이 절의 1~2단계는 PC마다 한 번, 토큰이 만료되면 다시 합니다.

1. GitHub의 Settings → Developer settings → Personal access tokens → Tokens (classic)에서 토큰을 만듭니다. 권한은 `read:packages` 하나만 고르고 만료일을 정합니다. GitHub Packages는 fine-grained 토큰을 받지 않습니다.
2. 자신의 터미널에서 아래 명령을 실행하고, 사용자 이름에 GitHub 계정, 비밀번호에 토큰을 입력합니다. npm이 토큰을 사용자 폴더의 `.npmrc`에 저장합니다. 토큰을 명령줄, 채팅, 저장소의 `.npmrc`에 쓰지 않습니다.

   ```bash
   npm login --scope=@buenhyden --auth-type=legacy --registry=https://npm.pkg.github.com
   ```

3. 두 패키지를 읽을 수 있는지 확인합니다. 버전과 해시가 나와야 합니다.

   ```bash
   npm view @buenhyden/design-tokens@3.18.0 version dist.integrity
   npm view @buenhyden/design-system@3.18.0 version dist.integrity
   ```

4. 실행 중인 개발 서버를 끄고 lockfile대로 설치합니다. `npm ci`는 `node_modules`를 지우고 다시 만들며, 받은 파일의 해시가 lockfile과 다르면 멈춥니다.

   ```bash
   npm ci
   npm ls @buenhyden/design-tokens @buenhyden/design-system
   git status --short
   ```

   두 패키지가 `package.json`과 같은 버전으로 나오고, `package.json`과 `package-lock.json`이 바뀌지 않아야 합니다.

5. 버전이 바뀌었으면 `.next/cache/webpack` 폴더를 지우고, 위 갱신 절차의 검증 명령을 실행합니다.

#### Troubleshooting

##### Symptoms

- **`npm ci`나 `npm view`가 `E401`로 실패함**: 토큰이 등록되지 않았거나 만료됐습니다. 로컬 설치 절차의 1~2단계를 다시 합니다.
- **`npm ci`가 `E403`이나 `E404`로 실패함**: 토큰에 `read:packages` 권한이 없거나 계정에 패키지 읽기 권한이 없습니다. 버전 번호가 실제로 있는지도 확인합니다.
- **`npm ci`가 `EPERM`으로 실패함(Windows)**: 이 저장소의 개발 서버 같은 프로그램이 `node_modules`의 파일을 쓰고 있습니다. 이때 `node_modules`는 일부만 지워진 상태로 남습니다. 그 프로그램을 끄고 `npm ci`를 처음부터 다시 실행합니다.
- **`npm ci`가 `EINTEGRITY`로 실패함**: 받은 파일이 lockfile의 해시와 다릅니다. 해시를 손으로 고치지 말고 멈춘 뒤 `hy.design-system`의 릴리스를 확인합니다.
- **한글 제목·본문이 시스템 폰트로 폴백됨**: `src/app/layout.tsx` `<head>`의 `MaruBuri` WOFF2 `@font-face`(`hangeul_static/webfont/MaruBuri/`) 또는 `pretendardvariable-dynamic-subset.css` `<link rel="stylesheet">`가 빠지거나, 404 URL을 참조하거나, `integrity`가 파일과 맞지 않을 때 발생합니다.
- **패럴랙스가 평면적으로 보이거나 모든 레이어가 같은 방향으로 움직임**: `src/app/globals.css`에서 `@buenhyden/design-system/styles/parallax-motion.css` import가 누락되었거나 수동 `.ds-plane` 규칙이 `parallax-motion.css`를 덮어쓴 경우입니다.
- **모바일 `375–390px`에서 주제 카드 텍스트가 좌우로 잘림**: `PortalWindowCarousel` 양옆 `<`/`>` 버튼이 모바일 트랙 폭을 좁혀 고정 폭 카드가 클리핑되는 경우입니다.
- **접근성 감사에서 중첩 `<main>` 또는 중복 `<meta name="color-scheme">`가 감지됨**: `BlogShell.tsx`에 `<main>`을 중복 선언했거나 `layout.tsx` `<head>`에 수동 `<meta name="color-scheme">`를 추가로 작성한 경우입니다.
- **테마 토글 직후 오프스크린 카드 썸네일이 이전 테마로 잠시 남음**: `BlogShell.tsx`의 `<WebThemeProvider>`에서 `warmOppositeLayersOnToggle` 옵션이 빠졌거나 `nb-warm-opposite-theme` 이벤트 발행이 비활성화된 경우입니다.

##### Next Action

1. `node_modules/@buenhyden/design-system/dist/` 파일을 직접 임시 패치하지 말고, 소비 경계 문제인지 업스트림 패키지 문제인지 먼저 분리합니다.
2. 소비 앱(`src/app/layout.tsx`, `src/components/`)에서 props와 토큰 유틸리티로 해결 가능한 경계·포컬·동기화 문제는 `feature/*` 브랜치에서 수정하고 `tests/e2e/{static-export,functional-and-a11y}.spec.ts`에 회귀 어설션을 추가합니다.
3. 업스트림 디자인 시스템 변경이 필요하거나 배포·보호 설정 변경이 동반되면 `frontend-implementer`, `devops-engineer`, 운영자에게 실패 명령과 증적을 전달해 승인 절차를 밟습니다.

## 적용과 확인

### 적용 방법

전제를 확인한 뒤 [Steps](#steps)를 순서대로 따르고, 막히면 [Troubleshooting](#troubleshooting)을 봅니다.

### 확인 기준

- `npm run test:e2e`가 `375px`, `768px`, `1440px` 세 뷰포트에서 아래 불변식을 모두 통과합니다:
  - 단일 `<main>` 랜드마크 (`document.querySelectorAll("main").length === 1`)
  - 단일 `<meta name="color-scheme">` (`length === 1`, 초기 `"light dark"`)
  - `MaruBuri` `@font-face` 등록·로드 및 `integrity`가 있는 `Pretendard Variable` 스타일시트의 적용
  - `.ds-plane[data-depth]` 3-평면 패럴랙스 존재 및 스크롤 중 첫 화면 고정(`[data-ds-stage]` `top` `0`)
  - 첫 화면 구역의 순서, 가로 오버플로우 `0`, 깨진 이미지 `0`
- `npm run verify:export`가 `./out/`의 링크·이미지·언어 격리·공개 경계를 종료 코드 `0`으로 통과합니다.

## 관계와 출처

### 관련 문서

- `defines`: [DESIGN.md](../../../DESIGN.md) — 시각 토큰, 타이포그래피, 3-평면 패럴랙스, CLS 계약 원본
- `requires`: `PROD-AD-0006` ([Stage 02 아키텍처](../../02.architecture/README.md)) — 디자인 시스템을 포함한 제품 아키텍처
- `operates`: [배포 Runbook](../03.runbooks/0003-deploy.md) — `./out` 빌드·감사·배포 및 라이브 스모크 절차
- `requires`: [승인 정책](../../00.workspace/04.quality/0003-approval.md) — `dev`/`main` 병합, 배포, 보호 설정 승인 경계
- `verifies`: [검증 Runbook](../../00.workspace/04.quality/0001-validation.md) — 변경 표면별 로컬 검증 명령

### 외부 근거

외부 자료를 기준으로 삼지 않습니다.
