---
title: "웹 로컬 글꼴"
version: "1.1.0"
type: "common/readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-15"
---

# 웹 로컬 글꼴

## Overview

Next.js 화면과 정적 OG 이미지가 함께 사용하는 글꼴 원본과 브라우저용 경량 글꼴을
관리합니다. TTF는 전체 원본, WOFF2는 브라우저 전달용 subset입니다.

## Scope

한국어 IBM Plex Sans KR, 영어 제목 Source Serif 4, 코드 JetBrains Mono의 원본·subset과
포함 문자 목록을 안내합니다. 시각 역할·대체 순서는 디자인 계약, 실제 로딩은 앱 layout이 소유합니다.

## Structure

| 직계 항목                                                      | 찾을 내용                                       |
| :------------------------------------------------------------- | :---------------------------------------------- |
| [IBMPlexSansKR-Regular.ttf](./IBMPlexSansKR-Regular.ttf)       | 한국어 본문 보통 굵기 전체 원본; OG·subset 입력 |
| [IBMPlexSansKR-Regular.woff2](./IBMPlexSansKR-Regular.woff2)   | 한국어 본문 보통 굵기 브라우저 전달 subset      |
| [IBMPlexSansKR-SemiBold.ttf](./IBMPlexSansKR-SemiBold.ttf)     | 한국어 본문 강조 굵기 전체 원본; OG·subset 입력 |
| [IBMPlexSansKR-SemiBold.woff2](./IBMPlexSansKR-SemiBold.woff2) | 한국어 본문 강조 굵기 브라우저 전달 subset      |
| [JetBrainsMono-Regular.ttf](./JetBrainsMono-Regular.ttf)       | 코드 보통 굵기 전체 원본; subset 생성 입력      |
| [JetBrainsMono-Regular.woff2](./JetBrainsMono-Regular.woff2)   | 코드 보통 굵기 브라우저 전달 subset             |
| [JetBrainsMono-SemiBold.ttf](./JetBrainsMono-SemiBold.ttf)     | 코드 강조 굵기 전체 원본; subset 생성 입력      |
| [JetBrainsMono-SemiBold.woff2](./JetBrainsMono-SemiBold.woff2) | 코드 강조 굵기 브라우저 전달 subset             |
| [SourceSerif4-OFL.txt](./SourceSerif4-OFL.txt)                 | Source Serif 4 재배포 라이선스                  |
| [SourceSerif4-Variable.ttf](./SourceSerif4-Variable.ttf)       | 영어 제목 가변 굵기 전체 원본; subset 생성 입력 |
| [SourceSerif4-Variable.woff2](./SourceSerif4-Variable.woff2)   | 영어 제목 가변 굵기 브라우저 전달 subset        |
| [subset-codepoints.json](./subset-codepoints.json)             | 글꼴 생성에 포함된 문자 범위                    |

## Usage

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

## Local Constraints

1. 설정·콘텐츠·앱에 공개 문자열을 추가하면 `npm run generate:font-subsets`를 실행합니다.
2. `fonttools[woff]`의 `pyftsubset`이 필요합니다. `PATH`에 없으면 `PYFTSUBSET_BIN`을 명시합니다.
3. WOFF2를 직접 편집하거나 다른 변환기로 덮어쓰지 않습니다.
4. 생성 뒤 글꼴 단위 테스트와 정적 내보내기를 검증합니다. 문자 범위·용량 테스트는
   웹 테스트의 `scripts/generate-font-subsets.unit.test.ts`가 소유합니다.

## Related Documents

- [로컬 글꼴 로딩](../layout.tsx)
- [글꼴 생성기](../../../scripts/build/README.md)
- [글꼴 회귀 테스트](../../../tests/README.md)
- [글꼴 명령](../../../package.json)
