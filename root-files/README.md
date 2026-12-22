---
title: "사이트 루트 정적 파일"
version: "1.2.2"
type: "common/readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-22"
---

# 사이트 루트 정적 파일

## Overview

공개 사이트 루트에 정확한 이름으로 제공할 작은 파일의 원본입니다. 광고 선언과 사이트
확인 파일을 보관하며 자산 동기화가 웹의 생성 공개 루트로 복사합니다.
폴더 이름은 `static/`이 아닙니다. Next.js는 프로젝트 루트의 `static/`을 예약해 정적 내보내기에
그대로 복사하므로, 그 이름이면 이 README까지 `/static/` 아래에 게시됩니다.

## Scope

외부 서비스가 파일명·내용·루트 경로를 요구하는 공개 선언과 확인 파일을 안내합니다.
일반 이미지·콘텐츠·생성 출력과 비밀값·개인 메모는 해당 소유 경로에 둡니다.

## Structure

| 직계 항목                                                    | 찾을 내용                      |
| :----------------------------------------------------------- | :----------------------------- |
| [ads.txt](./ads.txt)                                         | 공개 광고 선언                 |
| [googlee06938ebbfcbac49.html](./googlee06938ebbfcbac49.html) | 외부 서비스의 공개 사이트 확인 |

## Usage

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

## Local Constraints

1. 파일이 공개 루트에서 제공될 목적임을 확인합니다. 외부 서비스의 정확한 파일명·본문·경로를 유지합니다.
2. 서비스가 허용하지 않은 설명·주석을 확인 파일이나 광고 선언에 넣지 않습니다.
3. 원본만 이 폴더에 두고 생성 복사본은 `public/`·`out/`에서 관리합니다.
4. 변경 뒤 최소 자산·내보내기 검증을 실행하고 워크플로 변경에는 워크플로 검증을 추가합니다.
5. `prebuild`는 위 표의 두 파일만 이름으로 지정해 복사합니다. 새 파일을 게시하려면 복사 구현에도
   이름을 추가합니다. 개인 노트·초안·자격증명·스크린샷·임시 파일을 저장하지 않습니다.
6. `ads.txt`의 이름과 형식, `googlee06938ebbfcbac49.html`의 이름과 한 줄 확인 내용을 유지합니다.
7. 서비스 종료나 확인 만료 시 저장소 참조를 `rg`로 조사하고 실제 소유자가 없음을 확인한 뒤
   원본과 이 안내를 함께 갱신합니다.

### 실행과 검증 명령

아래 명령은 관련 원본·구현이 바뀔 때 작업 범위에 맞춰 선택합니다.
문서만 고친 경우에는 문서·링크 검사를 사용하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run build
npm run verify:export
```

```bash
node .github/scripts/validate-pages-workflow.mjs
```

## Related Documents

- [웹 빌드 흐름](../README.md)
- [복사 구현](../scripts/content/generate-static-seo-and-search.mjs)
- [검증 명령](../package.json)
