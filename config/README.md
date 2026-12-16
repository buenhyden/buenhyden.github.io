---
title: "사이트 설정 원본"
version: "1.9.0"
type: "common/readme"
status: "active"
owner: "devops-engineer"
updated: "2026-12-15"
---

# 사이트 설정 원본

## Overview

빌드와 사이트 화면이 읽는 TOML 원본입니다. 사이트 메타데이터, 공개 주소, 초안 포함,
페이지 나눔, 메뉴, 언어별 문구, 미디어·검색·분류와 공개 통합 설정을 관리합니다.
필드 형식과 병합·검증 동작은 실제 TOML, `SiteConfig`, 로더와 테스트가 소유합니다.

## Scope

기본·개발·운영 계층과 설정 소비자·검증 경로를 안내합니다. 콘텐츠 본문·프런트매터,
생성 공개 파일·내보내기·레지스트리, 비밀값·개인 환경, 색·글꼴·밀도·움직임 토큰은
이 폴더에서 관리하지 않습니다. 타입과 화면 대체 동작도 각 구현 소유자가 맡습니다.

## Structure

| 직계 항목                      | 찾을 내용                 |
| :----------------------------- | :------------------------ |
| [\_default/](./_default/)      | 공통값과 레지스트리       |
| [development/](./development/) | 개발·테스트 재정의        |
| [production/](./production/)   | 운영 재정의               |
| [content/](./content/)         | 게시가 가져오는 분류 입력 |
| [contracts/](./contracts/)     | 게시본 머리말 프로필      |
| [business/](./business/)       | 사업 사이트 프로필 계층   |

## Usage

`business/`는 사업 사이트가 자기 비공개 저장소로 옮겨 가기 전까지 임시로 두는 계층입니다.
`SITE_PROFILE=business`로 빌드할 때만 환경 계층 뒤에 병합되며 블로그 빌드는 읽지 않습니다.
사업 사이트의 제품·디자인 규칙은 [사업 사이트 자료](../docs/90.references/03.data/0001-business-site-product-design/README.md)에 있습니다.

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

## Local Constraints

1. 공통값은 `_default/`, 다른 값만 해당 환경 계층에 둡니다. 환경 폴더를 전체 복사하지 않습니다.
2. 새 키는 타입, 로더 정규화, 테스트와 공개 소비자를 먼저 확인합니다.
3. Posts·Blog·TIL의 `family`는 `blog`·`documentation`·`knowledge` 중 하나입니다. 속성 문구 레지스트리와 별도로 검사합니다.
4. 공개 문구는 사람이 읽는 표현을 사용하고 내부 구현 용어를 노출하지 않습니다.
5. 비밀값을 저장하지 않습니다. 통합 서비스가 공개값으로 요구하는 식별자만 허용합니다.
6. 키·파일 삭제나 이름 변경 전에 정확한 키·파일명·공개 경로를 `rg`로 조사합니다.
7. 키 종료는 로더·테스트·생성 파일·담당 안내를 함께 반영하며 생성 diff를 검토합니다.
8. 환경별 `params.toml`의 `env`는 선택한 계층과 일치해야 합니다.

로더의 환경 선택·병합은 [site-config-loader.ts](../src/lib/config/site-config-loader.ts)가 소유합니다.
기본 계층을 먼저 읽고 운영은 `production/`, 개발과 테스트는 `development/`를 병합합니다.
논리 파일은 `config`, `params`, `menus`, `attributes`이며 용도별 깊은 병합 후 타입으로
정규화합니다. 일부 빌드 도구가 기본 설정을 직접 읽으므로 로더와 의미를 맞춥니다.
같은 TOML 파일 안의 중복 키와 충돌하는 테이블은 오류입니다. 현재 로더가 지원하지 않는
인용 키, 점으로 연결된 키와 점으로 연결된 배열 테이블도 명시적으로 거부합니다. 서로 다른
환경 계층에서 같은 키를 재정의하는 것은 기존 우선순위에 따라 허용합니다.
YAML 계층도 병합 전에 객체와 배열의 `__proto__`, `constructor`, `prototype`
키를 거부합니다.

종료된 키 `uiText.homeSurface`, `uiText.recentEntries`, `uiText.taxonomyModal`,
`uiText.mobileMenu.archiveNavigation`, `uiText.searchModal`, `home.featuredSections`, `home.showSectionCounts`,
`home.recentHighlights`, `home.readingPosture`, `discovery`와 잘못된 환경 표시는 실패합니다.
현재 대체 항목은 `uiText.mobileMenu.menuLabel`, 루트 `sections`, `home.nowEntryCap`과
목적별 검색·분류·모음 화면입니다.

### 게시가 가져오는 입력

`content/`의 분류 사전·태그 목록·렌더링 프로필은 blog-data가 게시 풀 리퀘스트로 보내며,
여기서 손으로 고치지 않습니다. `contracts/`의 게시본 문서 프로필은 이 저장소가 소유하며 SDLC로 바꿉니다. 분류 사전은 공개
투영본입니다. 원본 작업공간의 노트 경로를 담는 `legacy_public_provenance`, `active_content_provenance`,
`content_provenance_intents`, `document_assignments`는 비어 있어야 하고, 하나라도 값이 있으면
빌드가 멈춥니다. 각 게시본의 지식 출처 확인은 blog-data가 하고 그 결과를
[knowledge-disclosure.json](../src/generated/knowledge-disclosure.json)으로 함께 보냅니다. 이
저장소의 빌드는 그 파일이 게시본 바이트와 맞는지, 초안을 가리키지 않는지만 확인합니다.

### 설정과 이미지 선택의 경계

현재 대표 미디어는 작성한 미디어 또는 검토된 입력 정체성과 정확히 일치하는 승인
레코드를 소비합니다. 검색 결과에만 작성 미디어 → 정확한 승인 레코드 → 승인된 주 지식
영역 → 승인된 형식 순서를 추가했습니다. 영역·형식 공통 등록은 검색 화면·언어·장식
역할과 원본 해시에 한정하며 섹션·전역·경로 대체는 사용하지 않습니다. 승인된 공통
25개 외의 목록을 자동 등록하지 않습니다. 현재 승인 입력은 웹 빌드의
`current-media-registrations.json`이 소유합니다. 검색 결과는 적격 이미지가 없으면
생성에 실패하며 선택적 화면의 글 전용 표시와 구분합니다.
설정의 프로필·아이콘과 실제 원고 참조 자산만 정규 공개 경로로 복사하며 원본 전체를
공개하지 않습니다. 원본과 공개 복사본은 [이미지 안내](../images/README.md)가 구분합니다.

이전 `params.image`, `params.blog`, `params.documentation` 블록은 종료했습니다.
About 메타데이터도 같은 의미 미디어 생산자를 사용하며 전역·섹션 기본 이미지로 되돌아가지
않습니다. Markdown 파일 탐색은 `assetResolution`이, 전달 형식은 `imageOptimization`이
맡습니다. 종료된 `imagePaths`나 `defaultThumbnail`을 새 별칭으로 재도입하지 않습니다.

언어별 `params.home.featuredPost`는 이미지가 아니라 문서를 선택하므로 설정이 소유합니다.
이 키를 생략하면 Home은 대표 글이 없는 기존 안내 화면과 읽기 경로를 표시합니다.
설정할 때는 `default`·`ko`·`en` 경로를 모두 적고 공개된 글을 지정해야 합니다.
잘못된 경로나 초안을 지정하면 검사가 실패하며 다른 글을 자동으로 선택하지 않습니다.
Home 대표 문서는 작성된 기록 미디어가 없으면 글로만 표시합니다.

### 화면 설정 소비

`menus.main.name`은 문자열 또는 `default`·`ko`·`en` 문구 맵을 받으며 로더가 문자열
대체 값과 `localizedName`을 만듭니다. 데스크톱과 모바일은 이름·제목·가중치에 같은
설정을 사용하고 기본 Posts·Blog·TIL·Search·About 탐색을 유지합니다. `label.text`는
기본 `buenhyden`, `label.icon`과 `label.iconHeight`는 헤더 표시에 연결됩니다.
빈 아이콘은 이미지를 끕니다. `profile.enabled=false`는 About 주석과 연락처를 숨깁니다.
직접 프로필 이미지와 작성한 120 × 120 치수는 별도 입력으로 유지합니다.
보조 Series·Tags·Categories 메뉴 행과 `attribute`는 종료했습니다. Posts·Blog·TIL의
`family`는 해당 섹션 설명이 없을 때 쓰는 문구 대체 값을 고르며 화면 종류는 경로가 정합니다.

분류 `sampleSize`는 기본 6이고 0이면 샘플 칩을 숨깁니다. 명시 값은 0 이상의 안전한
정수여야 합니다. `railMode`는 `inline`·`sticky`를 받고 기본은 `sticky`이며 잘못된
명시 값은 실패합니다. Home `nowEntryCap`, 관련 글 개수·점수와 About `moduleOrder`는
각 최종 선택기·렌더러에서 읽습니다. 후보나 원천 모듈이 적으면 표시 개수는 줄어듭니다.

검색은 한 색인·엔진과 언어별 페이지를 사용합니다. `fuseOpts`는 여덟 옵션만 허용하며
잘못된 타입·범위·잘못 놓인 최상위 검색 옵션을 거부합니다. 검색 필드는 `title`,
`urlPath`, `description`, `content`, `tags`, `categories`이고 `permalink`와 `summary`는
각각 `urlPath`와 `description` 별칭입니다. 명시 키 목록은 기본 가중치 목록을 대체하고
`location` 또는 `distance`를 명시하면 위치 점수를 사용합니다. 설정 `limit`은 실제
결과 수를 제한합니다. Search 화면은 전체 결과를 요청하고 이 숫자를 한 번에 표시할 결과
묶음 크기로 사용합니다. `uiText.searchModal`은 세 환경에서 종료 키로 거부합니다.

검색 결과 섹션 문구는 Posts·Blog·TIL만 유지하며 `uiText.searchSections.home`은
종료했습니다. 시리즈 개수 표시는 한국어와 영어 모두 `uiText.seriesPage.seriesCount`의
해당 언어 설정을 읽습니다.

`buildDrafts`는 개발·테스트에서 `true`, 운영에서 `false`여야 하는 정책 검증 값입니다.
실제 초안 선택은 `BLOG_ENV`의 공통 프로필 정책이 맡고 불일치 설정은 로더에서 실패합니다.
TOC의 `enabled`는 기술 글 자동 목차의 기본 허용 여부이고 `tocOpen`은 초기 펼침 상태입니다.
명시한 문서 `toc`는 자동 표시 기본값보다, 문서 `params.tocOpen`은 사이트 초기 상태보다
우선합니다. 목차 항목이 없으면 표시하지 않습니다.

미사용 레지스트리 `surface`와 다섯 항목, 사용하지 않는 UI 문구 12종, `authorTimeZone`,
`safari_pinned_tab`, `layout.pageMaxWidth`, `taxonomy.primaryTaxonomy`를 종료했습니다.
날짜의 기존 UTC 해석·표시 계약은 유지합니다. 종료 키의 재도입은 세 환경에서 실패하며
관련 타입·로더·소비자·fixture를 함께 정리합니다. 현재 원시 위치·타입·계층·세 환경 값·
최종 소비자와 조건은 수정 후 키별 census가 기록합니다. 로더 반환이나 CSS 변수
설정만으로 화면 효과를 입증하지 않으며 미해결 조건은 HOLD로 남깁니다.

### 설정 파일 선택

기본 `config.toml`은 공개 주소·페이지 나눔·초안 정책, `params.toml`은 메타데이터·언어·
테마·프로필·검색·Home·분류·댓글·자산 탐색·최적화·분석·문구, `menus.toml`은 주요 메뉴 순서와
조건부 섹션 설명 계열, `attributes.toml`은 실제 섹션과 화면의 언어별 문구를 맡습니다.
개발 `config.toml`은 로컬 주소·초안, 운영 `config.toml`은 운영 초안 정책을 재정의합니다.
환경별 `params.toml`은 해당 환경에서 다른 값만 보관하며 운영에는 공개 통합 식별자·토글을 둡니다.

### 실행과 검증 명령

아래 명령은 관련 원본·구현이 바뀔 때 작업 범위에 맞춰 선택합니다.
문서만 고친 경우에는 문서·링크 검사를 사용하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run typecheck
npm run test -- tests/unit/lib/config/config-loader.unit.test.ts
npm run validate:public-copy
```

```bash
node .github/scripts/validate-pages-workflow.mjs
npm run build:ci
npm run verify:export
```

## Related Documents

- [웹 설정 소비 흐름](../README.md)
- [검증 명령](../package.json)
