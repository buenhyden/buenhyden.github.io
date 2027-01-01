---
title: "buenhyden.github.io 빌드 시점 콘텐츠·미디어·SEO·정적 내보내기 파이프라인"
version: "1.2.2"
type: "governance/workspace-architecture-description"
status: "active"
owner: "architect"
updated: "2027-01-02"
artifact_id: "WS-AD-0006"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator approval for workspace architecture baseline in PR #324 (2026-12-30)"
---

# buenhyden.github.io 빌드 시점 콘텐츠·미디어·SEO·정적 내보내기 파이프라인

## 문서 개요

### 목적과 독자

이 기술서는 `buenhyden.github.io`의 상시 빌드 시점 데이터 및 정적 내보내기 파이프라인(`content/`의 한·영 Markdown과 `config/` JSON SSOT가 미디어 매니페스트 생성, 스키마 검증, SEO·검색 색인 생성, 정제된 Markdown 렌더링, Next.js 정적 내보내기, 빌드 후 로케일 HTML 패치, 배포 전 내보내기 감사를 거쳐 `./out/`이 되는 전체 과정)을 설명합니다. 유지보수자, `architect`, `frontend-implementer`, `devops-engineer`, 발행 검토자를 대상으로 합니다.

### 책임과 적용 범위

이 문서는 `config/`, `content/`(읽기 전용 입력), `public/`, `scripts/{media,content,validate,audit}/`, `src/lib/{content-loader,site-data,seo,safe-json-ld}.ts`에 걸친 구현된 상시 빌드 파이프라인을 소유합니다. 클라이언트 UI 라우팅과 디자인 시스템 합성은 [WS-AD-0005](0005-buenhyden-web-application.md)가, CI/CD 워크플로 단계와 GitHub Pages 배포는 [WS-AD-0004](0004-git-ci-and-release-delivery.md)가 소유합니다. 이 구조는 `REQ-0006-FR-0001`, `REQ-0006-FR-0007`~`REQ-0006-FR-0010`, `REQ-0006-IF-0001`, `REQ-0006-IF-0004`에 응답합니다.

## 내용 계약

### 입력과 전제

- 게시 콘텐츠는 검토된 발행 PR을 통해서만 `content/`(`entries/`, `topics/`, `series/`, `pages/`), `public/images/content/`, `config/taxonomy/`로 유입됩니다.
- 모든 설정과 콘텐츠 계약은 `config/schemas/*.schema.json` JSON Schema로 정의되며 Next.js 빌드 전에 Ajv로 검증합니다.
- 파이프라인은 런타임 서버와 빌드 시점 repository secret 없이 자급자족 정적 트리 `./out/`을 생성합니다.

### 본문과 규칙

#### 이해관계자와 관심사

| 이해관계자             | 주요 관심사                                                                        | 파이프라인 표면                                                                  |
| :--------------------- | :--------------------------------------------------------------------------------- | :------------------------------------------------------------------------------- |
| `frontend-implementer` | 결정론적 `prebuild`/`postbuild` 고정점, 안전한 Markdown 정제, 정확한 백링크 그래프 | `scripts/{media,content,validate}/`, `src/lib/{content-loader,site-data,seo}.ts` |
| 발행 검토자            | 초안 유출 0건, 스키마·태그 준수, 엄격한 `ko`/`en` 코퍼스 및 피드 격리              | `validate:config-contracts`, `test:contracts`                                    |
| 보안 및 공개 경계      | 정제된 HTML·JSON-LD, `./out/` 내 비공개 경로 및 `hy-business.web` 아티팩트 0건     | `rehype-sanitize`, `safe-json-ld.ts`, `validate:boundary`, `verify:export`       |
| `devops-engineer`      | 단일 빌드 재현성, 내보내기 트리 동등성, 깨진 링크·0바이트 이미지 0건               | `npm run build`, `verify:export`, `compare-export-trees.mjs`                     |

#### 제어 평면 및 시스템 경계

빌드 파이프라인은 읽기 전용 입력인 `content/`와 `config/`를 하나의 정렬된 패스에서 결정론적 생성 산출물과 검증된 정적 `./out/` 트리로 변환합니다.

계약 검증이 실패하면 Next.js 빌드가 시작되기 전에 중단되고, 내보내기 감사가 실패하면 GitHub Pages 업로드가 차단됩니다.

<!-- DIAGRAM:START id="build-inputs-and-outputs" type="context"
mermaid:
flowchart LR
  posts["Posts and pages<br/>content/"] ==> build["Static build<br/>npm run build"]
  contracts["Site contracts<br/>config/"] ==> build
  images["Images<br/>public/images/"] ==> build
  build ==> site["Static site<br/>out/"]
  build ==> manifests["Manifests<br/>src/generated/"]
  build ==> feeds["Feeds and search<br/>public/"]
  site ==> audit["Export audit<br/>verify:export"]
  audit ==> pages["GitHub Pages<br/>public site"]
-->

![The build reads posts, site contracts and images without changing them and writes the static site, manifests and feeds; only the static site goes through the export audit to GitHub Pages](../03.diagrams/build-inputs-and-outputs.svg)

<!-- DIAGRAM:END -->

다이어그램 검토 메모: `package.json`, `scripts/media/build-content-media.mjs`, `scripts/validate/validate-config-contracts.mjs`, `scripts/content/generate-static-seo-and-search.mjs`, `scripts/content/set-export-html-lang.mjs`, `scripts/audit/verify-static-export.mjs`와 대조 확인했습니다.

핵심 경계:

- **읽기 전용 콘텐츠 입력**: 빌드와 검증 스크립트는 `content/`를 절대 수정하지 않습니다. 생성 산출물은 오직 `src/generated/{image,story}-manifest.json`, `public/search-index.{ko,en}.json`, `public/{robots.txt,sitemap.xml,feed.xml,rss.ko.xml,rss.en.xml}`, `./out/`에만 씁니다.
- **빌드 시점 보안 정제**: Markdown은 `gray-matter`와 `unified`/`remark`/`rehype`(`remark-gfm`, `remark-math`, `@shikijs/rehype`, `rehype-katex`, `rehype-slug`)로 파싱한 뒤 엄격한 `https:/http:/mailto:` 프로토콜 허용 목록을 가진 `rehype-sanitize`를 통과하며, JSON-LD는 `src/lib/safe-json-ld.ts`로 이스케이프합니다.
- **빌드 전 정적 피드 생성**: `trailingSlash: true` 정적 내보내기에서의 디렉터리 충돌을 피하기 위해 `robots.txt`, `sitemap.xml`, `rss.{ko,en}.xml`, `feed.xml`, `search-index.{ko,en}.json`은 Next.js `route.ts` 대신 `prebuild` 단계에서 `public/`에 직접 생성합니다.

#### 구성 요소와 인터페이스

| 단계 / 모듈                                              | 입력                                                           | 출력 / 보장 사항                                                                                                                                                   |
| :------------------------------------------------------- | :------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/site/*.config.json` 및 `config/taxonomy/*.json`  | 운영자·발행 설정                                               | 사이트 이름, 댓글, 저자 링크, 6개 주제·패싯, DRP 프로필, 태그 레지스트리의 타입화된 SSOT                                                                           |
| `config/schemas/*.schema.json` (9개 스키마)              | JSON Schema 계약                                               | `scripts/validate/validate-config-contracts.mjs`(Ajv)로 강제                                                                                                       |
| `scripts/media/build-content-media.mjs`                  | `public/images/**`, 스토리 이미지 레이어                       | 결정론적 `src/generated/image-manifest.json` 및 `src/generated/story-manifest.json`                                                                                |
| `scripts/content/generate-static-seo-and-search.mjs`     | `content/**`, `config/**`, `src/generated/image-manifest.json` | 로케일 분리된 `public/search-index.{ko,en}.json`, `rss.{ko,en}.xml`, `feed.xml`, `sitemap.xml`, `robots.txt`                                                       |
| `src/lib/content-loader.ts` 및 `src/lib/site-data.ts`    | `content/**`, `config/**`, 생성 매니페스트                     | 로케일 분리 글·주제·시리즈·프로필 번들, DRP 강제, Shiki + KaTeX 정제 HTML, 양방향 백링크(`entries <-> projects <-> skills <-> experiences`)                        |
| `src/lib/seo.ts` 및 `src/lib/safe-json-ld.ts`            | 로케일 번들 및 `config/site/`                                  | 정규 URL(`canonical`), `hreflang` 대체 링크, OpenGraph/Twitter 메타데이터, XSS 안전 JSON-LD                                                                        |
| `scripts/content/set-export-html-lang.mjs` (`postbuild`) | `./out/en/**/*.html`                                           | 내보낸 모든 영어 HTML 문서의 `<html lang="ko">`를 `<html lang="en">`으로 치환                                                                                      |
| `scripts/validate/validate-config-contracts.mjs`         | `content/**`, `config/**`                                      | 스키마, 콘텐츠 폴더, 로케일 파일명 검증 및 `draft: false`가 아닌 모든 파일 차단                                                                                    |
| `scripts/validate/export/compare-export-trees.mjs`       | `./out/`                                                       | 결정론적 정적 내보내기 트리 동등성 비교                                                                                                                            |
| `scripts/audit/verify-static-export.mjs`                 | `./out/`                                                       | `.nojekyll`, `404.html`, 0이 아닌 실제 이미지 크기, 깨진 내부 링크 0건, `ko`/`en` 검색·RSS 격리, JSON-LD 안전성, About 원시 `mailto:` 0건, 사업·개발 잔재 0건 검증 |

##### Content Classification

필수 항목은 주제(`topic`) 하나뿐입니다. 주제가 해당 글에서 허용되는 패싯 값과 렌더링 프로필(DRP)을 결정하며 나머지는 점선으로 표시한 선택 항목입니다. 로더가 양방향을 채우므로 관련 페이지에서도 글로 역링크됩니다.

<!-- DIAGRAM:START id="content-classification" type="architecture"
mermaid:
flowchart TB
  entry["Entry<br/>content/entries/"] ==>|REQUIRED| topic["Topic<br/>one of six"]
  entry -.-> series["Series<br/>series, seriesPart"]
  entry -.-> tags["Tags<br/>tag-registry.json"]
  entry -.-> related["Related pages<br/>projects, skills, career"]
  topic ==> facet["Facet<br/>facet or techDomain"]
  topic ==> profile["Rendering profile<br/>default per topic"]
-->

![Classification tree: an entry has one required topic that opens its facet and rendering profile, and optional series, tags and related pages](../03.diagrams/content-classification.svg)

<!-- DIAGRAM:END -->

#### 실행·수명주기 관점

1. **빌드 전 준비(`npm run prebuild`)**: `build:media` → `validate:config-contracts` → `generate:seo-search` 순으로 실행합니다. `npm run build` 시 1회 자동 호출되며, 단독 실행하면 Next.js를 돌리지 않고 생성 매니페스트와 정적 피드만 갱신합니다.
2. **정적 컴파일(`npm run build`)**: `prebuild` 실행 후 `next build --webpack`으로 정적 라우트를 컴파일하고 `postbuild`(`set-export-html-lang.mjs`)로 영어 라우트의 `<html lang="en">`을 보장합니다.
3. **내보내기 및 계약 검증**: `npm run verify:export`가 `./out/`의 모든 HTML·이미지·피드·JSON-LD를 감사하고, `test:contracts`와 `test:integration`이 검색·동의어 색인, DRP 정책, Markdown 정제, 경계 불변식을 검증합니다.
4. **릴리스 재빌드 및 배포**: `pages-build-deploy.yml`이 단일 `npm run build` → `npm run verify:export` → SHA-256 아티팩트 감사 → GitHub Pages 배포 → 라이브 `smoke_post_deploy`를 수행합니다.

<!-- DIAGRAM:START id="content-delivery-pipeline" type="process"
mermaid:
flowchart LR
  author["Publication PR<br/>posts, taxonomy, images"] ==> contracts["Content checks<br/>schema, drafts, structure"]
  author ==> browser["Browser tests<br/>light, dark, WCAG AA"]
  subgraph ci["ci.yml"]
    contracts & browser
  end
  contracts ==> merge["Operator merge<br/>into main"]
  browser ==> merge
  merge ==> prebuild["Prebuild<br/>images, schema, feeds"]
  prebuild ==> export["Static export<br/>next build, postbuild"]
  export ==> audit["Export audit<br/>verify:export, SHA-256"]
  audit ==> deploy["Pages deploy<br/>github-pages"]
  deploy ==> smoke["Live check<br/>routes, source SHA"]
  subgraph pages["pages-build-deploy.yml"]
    prebuild & export & audit & deploy & smoke
  end
-->

![Pipeline: a publication pull request passes the content checks and the browser tests, the operator merges it into main, and the production workflow builds, audits, deploys and checks the live site](../03.diagrams/content-delivery-pipeline.svg)

<!-- DIAGRAM:END -->

위쪽 두 검사는 `ci.yml`에서 병렬로 실행되며 둘 다 통과해야 합니다. 아래쪽 줄은 병합 이후 실행되는 `pages-build-deploy.yml`입니다. 이미지 단계는 `.avif`·`.webp` 외 형식과 크기 예산을 초과한 파일을 거부합니다. 사이트 코드는 [WS-AD-0004](0004-git-ci-and-release-delivery.md)대로 `dev` 브랜치를 먼저 거칩니다.

#### 품질 속성 및 제약

- **결정론적 고정점**: 동일한 입력에 대해 `prebuild`나 `build`를 두 번 실행하면 바이트 단위로 동일한 매니페스트·피드·내보내기 트리가 생성됩니다(두 빌드를 비교할 때 `compare-export-trees.mjs`로 확인).
- **엄격한 빠른 실패(Fail-fast) 계약**: 미등록 태그, 잘못된 프런트매터, 누락된 필수 분류 항목, `draft: true`는 정적 HTML 생성이나 Pages 업로드 전에 즉시 실패합니다.
- **로케일 격리 탐색**: 한국어·영어 검색 색인과 RSS 피드는 별도 파일로 생성되며 `verify:export`와 `tests/contracts/site-search.contract.test.ts`로 교차 로케일 유출 0건을 검증합니다.
- **공개 경계 강제**: `validate:boundary`, `validate:config-contracts`, `verify:export`가 초안·비공개 경로·비밀값·분리된 `hy-business.web` 루트 유출 0건을 강제합니다.

## 적용과 확인

### 적용 방법

`config/schemas/`, `config/taxonomy/`, `scripts/{media,content,validate,audit}/`, 또는 `src/lib/{content-loader,site-data,seo,safe-json-ld}.ts`를 수정하기 전에 이 기술서를 확인합니다. 단계별 운영 절차는 [GDE-0002](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md)에 있습니다.

### 확인 기준

```bash
npm run validate:config-contracts
npm run test:contracts
npm run test:integration
npm run build
npm run verify:export
```

## 관계와 출처

### 관련 문서

- `requires`: [워크스페이스 목적 및 경계 정책](../../01.project/0001-workspace.md) — 루트 경계와 발행 PR 허용 경로 소유.
- `requires`: [공개 경계·보안·개인정보 운영 정책](../../../05.operations/02.policies/0001-public-boundary-and-privacy-policy.md) — 정적 내보내기 출력의 공개 경계와 개인정보 제약 소유.
- `operates`: [웹 애플리케이션 구현 및 콘텐츠 파이프라인 가이드](../../../05.operations/01.guides/0002-web-implementation-and-content-pipeline.md) — 운영 파이프라인 명령과 콘텐츠 작업 흐름 제공.
- `operates`: [배포 Runbook](../../../05.operations/03.runbooks/0003-deploy.md) — Pages 배포 및 배포 후 검증 절차 소유.
- `related`: [buenhyden.github.io 웹 애플리케이션·라우팅·디자인 시스템 아키텍처](0005-buenhyden-web-application.md) — 이 파이프라인을 소비하는 App Router UI와 디자인 시스템 프런트엔드 설명.
- `related`: [축약 GitFlow·계층화 CI·릴리스 배포 아키텍처](0004-git-ci-and-release-delivery.md) — CI 티어와 Pages 배포 내 빌드·내보내기 검사 위치.

### 외부 근거

이 파이프라인을 대체하는 외부 표준은 없으며, 계약은 `config/schemas/*.schema.json`, `scripts/validate/`, `scripts/audit/verify-static-export.mjs`로 강제합니다.
