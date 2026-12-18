---
title: "사이트 설정 원본"
version: "2.0.0"
type: "common/readme"
status: "active"
owner: "devops-engineer"
updated: "2026-12-18"
---

# 사이트 설정 원본

## Overview

빌드 시점에 검증되는 타입화된 JSON 설정 원본(SSOT)입니다. 기존 Hugo TOML 계층(`_default/`, `development/`, `production/`)과 분리된 `business/` 계층을 종료하고, 사이트 설정(`site/`), 빌드 전용 분류·프로필 계약(`taxonomy/`), JSON Schema(`schemas/`)의 세 루트로 통합했습니다.

## Scope

블로그의 사이트 메타데이터, 탐색, 저자·연락처 정책, 6개 주제 및 패싯, 렌더링 프로필 정책(`TOPIC_PROFILE_POLICY` / `DRP`), 태그 레지스트리와 검증 스키마를 보관합니다. 사업 사이트(`hy-business.web`)의 설정과 비밀값은 이 저장소에 두지 않습니다.

## Structure

| 직계 항목                  | 찾을 내용                                                                                                           |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------ |
| [site/](./site/)           | `site.config.json`, `navigation.config.json`, `author.config.json`                                                  |
| [taxonomy/](./taxonomy/)   | 빌드 전용 `topics-and-facets.json`, `rendering-profiles.json`, `tag-registry.json`                                  |
| [schemas/](./schemas/)     | `prebuild` 단계 AJV 검증용 JSON Schema (`*.schema.json`)                                                            |
| [templates/](./templates/) | 게시 콘텐츠(`entry`, `topic`, `series`, `project`, `skill`, `about`, `experiences`, `privacy`) 표준 마크다운 템플릿 |

## Usage

`prebuild` 단계에서 `scripts/validate/validate-config-contracts.mjs`가 모든 JSON 설정과 `content/` 마크다운 프런트매터를 `config/schemas/*.schema.json`으로 검증합니다. `config/taxonomy/`와 `config/schemas/`는 빌드·서버 전용 계약이며 `'use client'` 클라이언트 번들에 원문으로 포함하지 않습니다.

## Local Constraints

1. 비밀값을 저장하지 않습니다. 공개 식별자(GA4 측정 ID, 동의 기반 AdSense 퍼블리셔 ID, Giscus 저장소 ID)만 허용합니다.
2. 이메일 주소는 `author.config.json`의 `antiHarvesting` 정책에 따라 분할 보관하며, 렌더링 HTML에 원시 `mailto:`를 노출하지 않습니다.
3. 사업 사이트 계층(`config/business/`)이나 Hugo TOML(`*.toml`)을 다시 추가하지 않습니다.

## Verification

```bash
node scripts/validate/validate-config-contracts.mjs
node scripts/validation/validate-repository-boundary.mjs
```

## Related Documents

- [저장소 진입점](../README.md)
- [콘텐츠 로더](../src/lib/content-loader.ts)
- [패키지 스크립트](../package.json)
