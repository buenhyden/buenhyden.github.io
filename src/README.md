---
title: "사이트 코드"
version: "1.0.0"
type: "common/readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-15"
---

# 사이트 코드

## Overview

블로그의 Next.js 앱 코드입니다. 페이지와 라우트, 화면 구성 요소, 상태 공유, 게시본·라우트·설정을
읽는 라이브러리와 그 타입, 빌드가 만든 생성 파일이 들어 있습니다. 블로그 페이지의 리뉴얼과
수정은 이 폴더에서 [DESIGN.md](../DESIGN.md)와 [PRODUCT.md](../PRODUCT.md)를 기준으로 합니다.

## Scope

화면·라우트·구성 요소와 게시본 로딩 코드를 안내합니다. 게시본 본문(`content/`), 사이트
설정 원본(`config/`), 빌드 스크립트(`scripts/`), `blog-api` Worker(`api/`)와 테스트(`tests/`)는
각 폴더가 관리합니다.

## Structure

| 직계 항목                    | 찾을 내용                                             |
| :--------------------------- | :---------------------------------------------------- |
| [app/](./app/)               | App Router 페이지·라우트·레이아웃, 전역 스타일과 글꼴 |
| [components/](./components/) | 페이지가 조합하는 화면 구성 요소                      |
| [contexts/](./contexts/)     | 여러 화면이 함께 쓰는 상태                            |
| [lib/](./lib/)               | 게시본·라우트·설정·검색·메타데이터를 읽는 라이브러리  |
| [types/](./types/)           | 공용 타입                                             |
| [generated/](./generated/)   | 빌드 생성 파일과 게시가 가져오는 지식 공개 정보       |
| [AGENTS.md](./AGENTS.md)     | 에이전트용 작업 루트 진입                             |

## Usage

페이지 구성이나 디자인을 바꾸는 작업은 요구사항과 Spec에서 시작해 이 폴더에서 구현합니다.
`generated/`의 파일은 생성기가 만들므로 직접 고치지 않고 생성기를 다시 실행합니다.
`generated/knowledge-disclosure.json`은 게시 풀 리퀘스트로만 바뀝니다.

## Related Documents

- [디자인 명세](../DESIGN.md)
- [제품 명세](../PRODUCT.md)
- [사이트 설정 원본](../config/README.md)
- [스크립트](../scripts/README.md)
- [테스트](../tests/README.md)
