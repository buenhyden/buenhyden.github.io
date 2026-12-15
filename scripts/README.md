---
title: "사이트 자동화"
version: "2.1.0"
type: "common/service-readme"
status: "active"
owner: "backend-implementer"
updated: "2026-12-15"
---

# 사이트 자동화

## Service

### Purpose

이 저장소의 정적 사이트를 만들고 검증하는 자동화의 진입점입니다. 빌드 준비와 산출물,
공유 구현, 정적 내보내기 테스트 서버, 산출물 검증, 게시본 검사와 이미지 원본 검사가
여기에 있습니다. 실제 실행 동작은 루트 `package.json`의 명령과 각 진입점이 결정합니다.

공개 출력은 `content/`의 게시본에서만 만들어지며 초안이나 비공개 자료가 새면 안 됩니다.
초안 작성 도구는 이 저장소에 두지 않습니다.

### Interfaces

| 직계 항목                    | 찾을 내용                                                |
| :--------------------------- | :------------------------------------------------------- |
| [build/](./build/README.md)  | 빌드 준비·생성기·산출물                                  |
| [validate/](./validate/)     | 빌드 산출물·게시본 계약·원본 이미지 검사                 |
| [test/](./test/README.md)    | 정적 내보내기 테스트 서버·Playwright 실행 지원           |
| [lib/](./lib/README.md)      | 가져오기 전용 공유 구현: 콘텐츠·문서·Git·작업공간·미디어 |
| [validation/](./validation/) | 문서·에이전트 거버넌스 검사기                            |
| [setup/](./setup/)           | 에이전트 공급자 투영·Skill 링크 생성                     |
| [ops/](./ops/)               | 에이전트 Hook 런타임·작업 공간 기억·전역 Git Hook 연결   |
| [AGENTS.md](./AGENTS.md)     | 에이전트용 작업 루트 진입                                |

Related Documents:

- [패키지 명령](../package.json)
- [테스트](../tests/README.md)
- [이미지 원본](../images/README.md)

## Usage

### Prerequisites

Node.js 26 이상이 필요하며, 기준은 `package.json`의 `engines.node`(`>=26`)와 `.nvmrc`(`26`)입니다.
의존성은 저장소 루트에서 `npm ci`로 설치하고, 명령은 저장소 루트에서 `npm run <name>`으로
실행합니다. 브라우저 검증에는 Chromium이 필요합니다.

### Selected Start

수정 전에 아래 Local Constraints에서 현재 소유자와 작업 경계를 확인합니다.

Local Constraints:

1. `package.json`과 실제 가져오기 관계에서 명령과 호출자를 확인합니다.
2. 공유 구현은 `lib/`, 실행 진입점은 해당 책임 폴더에 둡니다.
3. 테스트는 임시 입력·출력 루트를 쓰고 추적된 원본을 재생성하지 않습니다.
4. 비밀값·배포 토큰·자격증명은 문서·테스트·로그·생성 출력에 노출하지 않습니다.

## Checks

### Readiness

아래 명령은 관련 구현이 바뀔 때 작업 범위에 맞춰 선택하며, 여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
npm run typecheck
npm run test:unit
npm run validate:content-contracts
node scripts/validate/images/validate-image-budget.mjs
```

### Failure Handling

이 폴더의 소유자는 `backend-implementer`입니다(frontmatter 기준). 확인할 대상은 Checks 명령의 종료 코드와
하위 폴더 README가 소유한 생성기·검증기의 실패 출력입니다. 검사 중에는 추적된 원본을 재생성하지 않으므로
실패해도 원본은 바뀌지 않은 채 남습니다. 수정이 이 폴더의 범위를 벗어나야 하거나 필요한 승인이 없으면
작업을 멈추고 운영자에게 확인합니다.
