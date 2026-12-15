---
title: "buenhyden.github.io"
version: "2.1.0"
type: "common/root-readme"
status: "active"
owner: "frontend-implementer"
updated: "2026-12-15"
---

# buenhyden.github.io

## Purpose

`https://buenhyden.github.io/`의 공개 블로그 저장소입니다. 사이트 코드, 게시된 글(`content/`),
설정·이미지·정적 파일과 이를 검증해 GitHub Pages에 배포하는 자동화를 한 저장소에 둡니다.
Next.js App Router로 정적 내보내기를 만들며, 원본 작업공간 `blog-data`와 별도로 관리·운영합니다.
사업 사이트(`https://buenhyden.pages.dev/`)도 자기 비공개 저장소로 옮겨 가기 전까지 임시로 이 저장소에 있으며,
같은 원본을 `business` 사이트 프로필로 빌드합니다. 그 분리 계획은 [SPEC-0001](./docs/03.specs/README.md)이 다룹니다.

### Audience

사이트의 화면·설정·빌드·배포를 고치는 사람과 에이전트, 그리고 게시 PR을 검토하는 운영자가 읽습니다.

### Outcome

- 공개 출력은 `content/`의 게시본(`draft: false`)에서만 만들어지며, 초안·원본 노트·비밀값은 이 저장소에 들어오지 않습니다.
- 글은 `blog-data`가 여는 게시 PR로 들어옵니다. 원문 하나와 그 번역본이 한 PR에 함께 오며, 운영자가 두 게시본을 검토한 뒤 병합합니다.
- 게시된 글을 고칠 때도 이 저장소의 PR로 고칩니다.

## Getting Started

### Prerequisites

Node.js 26 이상이 필요합니다. 기준은 `package.json`의 `engines.node`(`>=26`)와 `.nvmrc`(`26`)입니다.
브라우저 검증에는 Chromium이 필요합니다. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 쓰지 않습니다.

### First Use

저장소 루트에서 실행합니다.

```bash
npm ci
npm run typecheck
npm run test:unit
npm run dev
```

개발 서버는 `--hostname 127.0.0.1`로 묶입니다. 운영 빌드 결과는 `out/`, 개발 빌드 결과는 `out-development/`,
격리 작업공간은 `.profile-runs/`에 생깁니다. 초안을 미리 볼 때는 로컬 빌드의 콘텐츠 경로를
작업 중인 초안 폴더로 지정하며, 그 설정은 커밋하지 않습니다.

자주 쓰는 명령:

| 목적              | 명령                                                                                                      |
| :---------------- | :-------------------------------------------------------------------------------------------------------- |
| 개발·빌드         | `npm run preflight`, `npm run dev`, `npm run build`, `npm run start`                                      |
| CI·출처 준비      | `npm run build:ci`, `npm run build:manifest`                                                              |
| 코드              | `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:unit`, `npm run test:node`     |
| 경로·분류 최신성  | `npm run generate-route-map`, `npm run verify:route-map`, `npm run validate:taxonomy-slugs`               |
| 게시본 검사       | `npm run validate:content-contracts`, `npm run validate:draft-guard`                                      |
| 내보내기·브라우저 | `npm run verify:export`, `npm run test:browser:release`, `npm run test:build-check`, `npm run test:smoke` |
| 종합              | `npm run quality:gate`                                                                                    |

## Repository Map

### Current Paths

| Path                                           | Purpose                                                                                         |
| :--------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| [src/](./src/)                                 | 앱·구성요소·라이브러리·생성 레지스트리                                                          |
| [content/](./content/)                         | 게시된 글과 섹션 색인                                                                           |
| [business-content/](./business-content/)       | 임시로 둔 사업 사이트 페이지(현재 모두 초안)                                                    |
| [config/](./config/README.md)                  | 사이트 설정, 분류 사전·태그 목록·렌더링 프로필, 문서 계약, 임시 사업 사이트 프로필(`business/`) |
| [images/](./images/README.md)                  | 이미지 원본                                                                                     |
| [root-files/](./root-files/README.md)          | 루트 공개 파일                                                                                  |
| [api/](./api/)                                 | 선택형 반응 API(`blog-api` Worker) 원본                                                         |
| [scripts/](./scripts/README.md)                | 빌드·검증·테스트 서버·공유 구현                                                                 |
| [tests/](./tests/README.md)                    | 단위·통합·브라우저·Node 테스트와 fixture                                                        |
| [.github/](./.github/)                         | Pages 빌드·배포·사업 사이트 배포 workflow와 그 계약 검사                                        |
| [docs/](./docs/README.md)                      | 요구사항·설계·변경·운영 문서와 작업 정책                                                        |
| [.agents/](./.agents/README.md)                | 에이전트 공통 정책·Role·Skill                                                                   |
| [.claude/](./.claude/README.md)                | Claude 연결 설정                                                                                |
| [.codex/](./.codex/README.md)                  | Codex 연결 설정                                                                                 |
| [PRODUCT.md](./PRODUCT.md)                     | 블로그 제품 명세                                                                                |
| [DESIGN.md](./DESIGN.md)                       | 블로그 디자인 명세                                                                              |
| [AGENTS.md](./AGENTS.md)                       | 에이전트 공통 진입                                                                              |
| [package.json](./package.json)                 | 명령·의존성·Node 기준                                                                           |
| [next.config.ts](./next.config.ts)             | 정적 내보내기 설정                                                                              |
| [tsconfig.json](./tsconfig.json)               | TypeScript 경로·검사 설정                                                                       |
| [vitest.config.ts](./vitest.config.ts)         | 단위·통합 테스트 발견·커버리지                                                                  |
| [playwright.config.ts](./playwright.config.ts) | 브라우저 테스트 발견·실행                                                                       |
| [eslint.config.mjs](./eslint.config.mjs)       | lint 규칙                                                                                       |
| [commitlint.config.ts](./commitlint.config.ts) | 커밋 메시지 규칙                                                                                |
| [CHANGELOG.md](./CHANGELOG.md)                 | 사이트 변경 기록                                                                                |

`public/`, `out/`, `src/generated/`와 경로·검색·SEO 산출물은 생성 출력이며 직접 고치지 않습니다.

### Owners

| 영역                     | 소유자                 |
| :----------------------- | :--------------------- |
| 화면·구성요소·디자인     | `frontend-implementer` |
| 빌드·검증 자동화, `api/` | `backend-implementer`  |
| 테스트                   | `qa-engineer`          |
| workflow·배포            | `devops-engineer`      |
| 게시본 병합·배포 승인    | 운영자                 |

## Support

### Help

배포 흐름:

1. 현재는 `blog-data`의 `main` 원본 CI가 성공하면 이 저장소의 `Pages CI Build and Deploy`를 부르고,
   이 workflow가 `blog-data`의 원본을 받아 빌드·배포합니다. 이 저장소의 사이트 코드가 배포에 쓰이기 시작하는
   전환은 별도 승인을 받아 한 번에 바꿉니다.
2. `deploy` job이 artifact를 GitHub Pages에 배포하고, `smoke_post_deploy` job이 실제 사이트의 manifest와 HTML 표식을 확인합니다.
3. workflow는 기본 권한을 모두 막고 job마다 필요한 권한만 줍니다.

`buenhyden.pages.dev`는 사업 사이트입니다. 사업 사이트가 이 저장소에 있는 동안 `Business Site Deploy`
workflow가 `npm run build:business`로 `out-business/`를 만들어 Cloudflare Pages 프로젝트 `buenhyden`에 올립니다.
운영자가 `main`에서만 시작하며, 토큰과 계정 ID는 보호된 `business-site` Environment에 있습니다.

`blog-data`와의 관계: 이 저장소는 `blog-data`에 `pages` submodule로 등록되어 있습니다. `blog-data`는 이 저장소의
커밋 하나를 가리킬 뿐이며, 두 저장소는 서로의 코드를 가져다 쓰지 않습니다.

### Related Documentation

- [사이트 자동화](./scripts/README.md)
- [테스트](./tests/README.md)
- [설정](./config/README.md)

```bash
node --test .github/scripts/validate-pages-workflow.test.mjs
node .github/scripts/validate-pages-workflow.mjs
```
