---
title: "워크스페이스 공통 업무 기준 안내"
version: "1.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
---

# 워크스페이스 공통 업무 기준 안내

## Responsibility

### Purpose

공개 블로그를 만들고, 검토하고, 새로 디자인하고, 배포하는 사람과 에이전트가 함께 지키는 업무 기준을
안내합니다. 저장소의 목적과 용어, 작업 흐름, 승인, Git, 문서, 품질, 환경, 유지 규칙이 여기에 있습니다.
에이전트의 진입, 역할, 위임은 [에이전트 라우터](../../.agents/README.md)가 소유하며 이 폴더의 규칙을
복제하지 않고 필요한 시점에 읽습니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 사이트 요구, 구조, 운영 절차, 개별 변경, 작성 형식은 아래
책임 지도의 원본이 소유합니다.

## Current Contents

### Paths

직접 자식과 관련 원본은 아래 탐색 링크에서 확인합니다.

Active Documents:

| Path                                            | Purpose                                                        |
| :---------------------------------------------- | :------------------------------------------------------------- |
| [01.project/](./01.project/README.md)           | 저장소의 목적, 작업 루트, 발행 PR의 경계와 도메인 용어         |
| [02.architecture/](./02.architecture/README.md) | 작업 시스템의 구조 설명과 지속적인 결정의 색인                 |
| [03.process/](./03.process/README.md)           | SDLC, 문서 수명주기, 문서 작성, Git, 구조 결정과 Git 작업 절차 |
| [04.quality/](./04.quality/README.md)           | 검증 절차, 품질과 검사 배치, 승인과 보호 행위                  |
| [05.environment/](./05.environment/README.md)   | Node, 호스트 러너, 비밀값 경계를 포함한 실행 환경 기준         |
| [06.maintenance/](./06.maintenance/README.md)   | 의존성 갱신, 링크 점검, 작업 영역 정리                         |

### Owners

책임 계층마다 의미 원본은 하나입니다. 같은 의미를 두 계층에서 따로 고치지 않습니다.

| 계층           | 의미                                      | 원본                                                                                                                             |
| :------------- | :---------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| W 워크스페이스 | 공통 업무 기준                            | 이 폴더                                                                                                                          |
| P 현재 제품    | 지속 요구, 운영 절차, 제품·디자인 기준    | [요구](../01.requirements/README.md), [운영](../05.operations/README.md), [PRODUCT](../../PRODUCT.md), [DESIGN](../../DESIGN.md) |
| R 요청·변경    | 범위, 수용 기준, 작업, 증거, 개발 중 구조 | [변경 패키지](../03.specs/README.md), [개발 중 구조](../02.architecture/README.md)                                               |
| A 실행자       | 진입, 역할, 위임, 컨텍스트                | [에이전트 라우터](../../.agents/README.md), `.claude/`, `.codex/`                                                                |
| I 실행 강제    | 검사기, Hook, CI, 시험                    | `scripts/`, `tests/`, `.github/`                                                                                                 |
| T 작성 형식    | 프로필, 스키마, 템플릿, 안정 식별자       | [Registry와 템플릿](../99.templates/README.md)                                                                                   |

## Usage

### Entry Points

How to Work in This Area:

작업을 시작할 때 [업무 흐름 기준](./03.process/README.md)의 SDLC로 변경 유형과 필요한 기록을 고르고,
[품질 기준](./04.quality/README.md)으로 검사를 고릅니다. 발행 PR은 SDLC 변경이 아니며 승인 정책의
발행 PR 절을 따릅니다.

- [업무 흐름 기준](./03.process/README.md)
- [품질 기준](./04.quality/README.md)
- [프로젝트 범위 기준](./01.project/README.md)

### Checks

`node scripts/validation/validate-document-profiles.mjs --check`와
`node scripts/validation/validate-cross-links.mjs`가 정책 형식과 링크를 확인합니다.
정적 검사 통과는 공급자의 실제 로딩이나 Hook 시행을 증명하지 않습니다.
