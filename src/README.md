---
title: "사이트 코드"
version: "2.0.0"
type: "common/readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-18"
---

# 사이트 코드

## Overview

단독 이중언어(`ko` / `en`) 개인 블로그의 Next.js App Router 앱 코드입니다.
로컬 벤더링된 `@buenhyden/design-system`(`vendor/design-system`)을 소비해 페이지·라우트,
블로그 UI 컴포넌트, 로케일 사전, 콘텐츠 로더·검색·SEO 라이브러리와 빌드 전 생성 매니페스트를 보관합니다.
수정과 리뉴얼은 [DESIGN.md](../DESIGN.md)와 [PRODUCT.md](../PRODUCT.md)를 기준으로 합니다.

## Scope

화면·라우트·구성요소·i18n·로더·SEO 코드를 안내합니다. 게시본 본문(`content/`), 사이트
설정 원본(`config/`), 벤더링된 디자인 시스템(`vendor/design-system/`), 자동화 스크립트(`scripts/`)와
테스트(`tests/`)는 각 폴더가 관리합니다.

## Structure

| 직계 항목                    | 찾을 내용                                                                                                         |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| [app/](./app/)               | App Router 페이지·`[locale]` 라우트·레이아웃·404 페이지·전역 스타일                                               |
| [components/](./components/) | 헤더·푸터·랜딩·아카이브·독자·프로필·지도·AdSense 블로그 UI 구성요소                                               |
| [i18n/](./i18n/)             | 한국어(`ko.ts`)·영어(`en.ts`) 분리 사전 및 로케일 유틸리티                                                        |
| [lib/](./lib/)               | 마크다운 로더(`content-loader.ts`), 가중치 검색(`search.ts`), SEO/JSON-LD(`seo.ts`, `safe-json-ld.ts`), 설정 로더 |
| [generated/](./generated/)   | `scripts/media/build-content-media.mjs`가 생성하는 `image-manifest.json`                                          |
| [AGENTS.md](./AGENTS.md)     | 에이전트용 작업 루트 진입                                                                                         |

## Usage

페이지 구성이나 디자인을 바꾸는 작업은 요구사항(`REQ-0006`)과 Spec(`SPEC-0003`)을 확인한 뒤
이 폴더에서 구현합니다. `generated/image-manifest.json`은 생성기가 만들므로 직접 수정하지 않고
`npm run build:media` 또는 `npm run prebuild`로 재생성합니다.

## Related Documents

- [디자인 명세](../DESIGN.md)
- [제품 명세](../PRODUCT.md)
- [사이트 설정 원본](../config/README.md)
- [스크립트](../scripts/README.md)
- [테스트](../tests/README.md)
