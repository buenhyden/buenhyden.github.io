---
title: "사이트 코드"
version: "2.2.0"
type: "common/readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-23"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 사이트 코드

## 문서 개요

### 목적과 독자

단독 이중언어(`ko` / `en`) 개인 블로그(`https://buenhyden.github.io/`)의 Next.js App Router 정적 내보내기(`output: "export"`, `trailingSlash: true`) 애플리케이션 코드입니다.
`@buenhyden/design-system`을 소비해 정적 페이지·라우트, 블로그 UI 뷰, 로케일 분리 사전, 마크다운 정제 로더·검색·SEO 라이브러리와 `prebuild` 생성 미디어 매니페스트를 보관합니다.
제품 계약은 [PRODUCT.md](../PRODUCT.md), 시각·모션·접근성 계약은 [DESIGN.md](../DESIGN.md)가 소유합니다.

### 책임과 적용 범위

화면·라우트·구성요소·i18n·로더·검색·SEO 코드를 안내합니다. 게시본 본문(`content/`), 사이트 설정·분류·스키마 원본(`config/`), 자동화 스크립트(`scripts/`)와 테스트(`tests/`)는 각 폴더가 관리합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일이 기준입니다. 명령은 저장소 루트에서 의존성을 설치한 뒤 실행합니다.

### 본문과 규칙

#### Structure

| 직계 항목                    | 역할                                                                                          |
| :--------------------------- | :-------------------------------------------------------------------------------------------- |
| [app/](./app/)               | App Router 정적 라우트, 루트·로케일 레이아웃, 웹폰트·테마 초기화, 전역 스타일, 404 페이지     |
| [components/](./components/) | 쉘·헤더·푸터, 랜딩·아카이브·독자·프로필·404 뷰, 지연 지도, CLS 안전 광고 슬롯, 댓글, JSON-LD  |
| [i18n/](./i18n/)             | 한국어·영어 분리 사전 및 활성 로케일 단독 로더                                                |
| [lib/](./lib/)               | 서버 전용 마크다운 정제·DRP·백링크 로더, 빌드 캐시, 브라우저 가중치 검색, SEO·JSON-LD, 스트림 |
| [generated/](./generated/)   | `prebuild` 단계에서 생성하는 미디어 매니페스트(수동 편집 금지)                                |
| [AGENTS.md](./AGENTS.md)     | 에이전트용 작업 루트 진입                                                                     |

#### Local Constraints

- 클라이언트 컴포넌트(`'use client'`)에서 서버·빌드 전용 로더, `config/taxonomy/` 또는 Node.js `fs` 모듈을 런타임 import하지 않습니다(타입 전용 `import type`과 Server Component 직렬화 props만 전달).
- `<CanonicalShell>`이 내부에 `<main id="main-content">`를 렌더링하므로 하위 페이지·뷰에 `<main>`을 중첩하지 않습니다.
- 루트 레이아웃은 `viewport.colorScheme: "light dark"`를 단일 선언하고 수동 `<meta name="color-scheme">` 태그를 중복 작성하지 않습니다.
- 모든 JSON-LD는 `<`를 `\u003c`로 이스케이프하는 안전 직렬화기를 거쳐 출력하고, About 정적 HTML에는 원시 `mailto:` 링크를 포함하지 않습니다.
- 여행 경로 지도는 `waypoints`가 존재하는 글에서만 `ssr: false` 지연 로드하며, 광고 슬롯은 고정 `min-height` 컨테이너와 `IntersectionObserver`로 CLS 0을 유지합니다.

## 적용과 확인

### 적용 방법

페이지·컴포넌트·로더를 수정할 때는 먼저 [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md) 및 [운영 문서 안내](../docs/05.operations/README.md)의 디자인 시스템·웹 구현 가이드와 공개 경계 정책을 확인합니다. `generated/` 산출물은 직접 편집하지 않고 `npm run build:media` 또는 `npm run prebuild`로 재생성합니다.

### 확인 기준

`npm run build`는 `prebuild`를 1회 자동 실행합니다.

```bash
npm run lint
npm run typecheck
npm run validate:public-copy
npm run test:contracts
npm run test:unit
npm run test:integration
npm run build
npm run verify:export
npm run test:e2e
```

## 관계와 출처

### 관련 문서

- [제품 명세](../PRODUCT.md)
- [디자인 명세](../DESIGN.md)
- [운영 문서 안내](../docs/05.operations/README.md)
- [사이트 설정 원본](../config/README.md)
- [스크립트](../scripts/README.md)
- [테스트](../tests/README.md)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
