---
title: "사이트 설정 원본"
version: "2.1.1"
type: "common/readme"
status: "active"
owner: "devops-implementer"
updated: "2026-12-31"
scope:
  subject: "pages"
  layer: "product"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 사이트 설정 원본

## 문서 개요

### 목적과 독자

빌드 시점에 검증되는 타입화된 JSON 설정 원본(SSOT)입니다. 사이트 설정(`site/`), 빌드 전용 분류·프로필 계약(`taxonomy/`), JSON Schema(`schemas/`), 콘텐츠 템플릿(`templates/`)의 네 폴더로 나뉩니다.

### 책임과 적용 범위

블로그의 사이트 메타데이터, 탐색, 저자·연락처 정책, 6개 주제 및 패싯, 렌더링 프로필 정책(`TOPIC_PROFILE_POLICY` / `DRP`), 태그 레지스트리와 검증 스키마를 보관합니다. 사업 사이트(`hy-business.web`)의 설정과 비밀값은 이 저장소에 두지 않습니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일이 기준입니다. 명령은 저장소 루트에서 의존성을 설치한 뒤 실행합니다.

### 본문과 규칙

#### Structure

| 직계 항목                  | 찾을 내용                                                   |
| :------------------------- | :---------------------------------------------------------- |
| [site/](./site/)           | 사이트 이름·댓글과 저자 연락처 설정 JSON                    |
| [taxonomy/](./taxonomy/)   | 빌드 전용 주제·패싯·렌더링 프로필(DRP)·태그 레지스트리 JSON |
| [schemas/](./schemas/)     | `prebuild` 단계 AJV 검증용 JSON Schema                      |
| [templates/](./templates/) | 게시 콘텐츠 표준 마크다운 템플릿                            |

#### Local Constraints

1. 비밀값을 저장하지 않습니다. Giscus 저장소 ID 같은 공개 식별자만 허용합니다. `site/`에는 코드가 읽는 값만 둡니다. 화면 문구와 메뉴는 `src/i18n/`과 `src/components/`에 있습니다.
2. 이메일 주소는 `site/`의 저자 설정(`antiHarvesting`)에 따라 분할 보관하며, 렌더링 HTML에 원시 `mailto:`를 노출하지 않습니다.
3. 사업 사이트 계층(`config/business/`)이나 Hugo TOML(`*.toml`)을 다시 추가하지 않습니다.

## 적용과 확인

### 적용 방법

`prebuild` 단계에서 `scripts/validate/validate-config-contracts.mjs`가 모든 JSON 설정과 `content/` 마크다운 프런트매터를 `config/schemas/*.schema.json`으로 검증합니다. `config/taxonomy/`와 `config/schemas/`는 빌드·서버 전용 계약이며 `'use client'` 클라이언트 번들에 원문으로 포함하지 않습니다.

### 확인 기준

```bash
node scripts/validate/validate-config-contracts.mjs
node scripts/validation/validate-repository-boundary.mjs
```

## 관계와 출처

### 관련 문서

- [저장소 진입점](../README.md)
- [콘텐츠 로더](../src/lib/content-loader.ts)
- [패키지 스크립트](../package.json)

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
