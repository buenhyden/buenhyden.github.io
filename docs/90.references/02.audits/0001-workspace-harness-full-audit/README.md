---
title: "워크스페이스 거버넌스 및 AI 에이전트 하네스 124개 항목 전수 감사"
version: "0.2.2"
type: "reference/audit-pack"
status: "draft"
owner: "doc-governor"
updated: "2027-01-03"
artifact_id: "AUD-0001"
layer: "references"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 워크스페이스 거버넌스 및 AI 에이전트 하네스 124개 항목 전수 감사

## 문서 개요

### 목적과 독자

이 감사 묶음(`AUD-0001`)은 독립 공개 정적 블로그 저장소 `buenhyden.github.io`의 거버넌스, AI 에이전트 하네스, CI/CD, QA/TEST, SDLC, 정책, 문서화 전 영역(총 124개 세부 항목)을 실제 파일과 실행 증거에 대조해 진단한 기준선 증거입니다. 독자는 저장소 운영자, `doc-governor`, `agent-runtime-engineer`, `devops-engineer`, `devops-implementer`, `qa-engineer`입니다.

### 책임과 적용 범위

이 묶음은 2027-01-01 기준 `buenhyden.github.io` 저장소의 네이티브 스택(TypeScript 7.1.x · Next.js 16.5.3 정적 내보내기 · Node 26 ESM) 진단, 미흡·누락·중복·상충 항목, 불필요 자산 슬림화(Zero-Bloat) 후보, 그리고 공통 표준과 저장소 특이 구현의 분리 기준을 소유합니다. 감사는 비규범 증거이며 정책 변경이나 승인 권한을 직접 부여하지 않습니다.

## 내용 계약

### 입력과 전제

- 감사 기준 트리: 초기 기준선 `dev`(`a278608f89`)·PR #388(`3ac1c9b`)에 이어 `dev` `558a72a20a`(PR #386~#391 병합 완료) 및 4중 제로 트러스트 추가 검사(`m0008`)의 실제 추적 파일과 검증기 실행 결과.
- 공개 저장소 경계: 본 묶음은 공개 저장소에 추적되므로 비공개 저장소명(허용된 `blog-data`, `hy-business.web`, `buenhyden/hy.design-system` 제외), 내부 호스트 주소, 시크릿, 원천 미게시 문맥을 일절 포함하지 않습니다.

### 본문과 규칙

#### Structure

| Member                                                                                           | Artifact ID      | 범위 (총 124개 항목 1:1 매핑)                                                                                   |
| :----------------------------------------------------------------------------------------------- | :--------------- | :-------------------------------------------------------------------------------------------------------------- |
| [m0001-workspace-common-and-folders.md](./m0001-workspace-common-and-folders.md)                 | `AUD-0001-m0001` | 워크스페이스 공통(#1~#3): `00.workspace` vs `.agents` 책임 분리, 문서 중복·상충, 3대 작업 폴더 체계             |
| [m0002-ai-agent-harness-core.md](./m0002-ai-agent-harness-core.md)                               | `AUD-0001-m0002` | AI Agent 핵심(#1~#34): 공통 메모리·세션·`request-brief`, `Tier 0~3`, 공급자 최신화, 3대 필수 스킬               |
| [m0003-ai-agent-harness-advanced.md](./m0003-ai-agent-harness-advanced.md)                       | `AUD-0001-m0003` | AI Agent 심화(#35~#67+확장): 모델×Effort, `verify:fast`, 훅·자가 치유, 원자 Task, 독립 검수, Eval               |
| [m0004-cicd-and-qa-test.md](./m0004-cicd-and-qa-test.md)                                         | `AUD-0001-m0004` | CI/CD(#1~#6) 및 QA & TEST(#1~#4): 티어드 CI, 보안 스캔, PR Diff 커버리지, 5대 시점 최적화, 야간 배치            |
| [m0005-sdlc-and-policies.md](./m0005-sdlc-and-policies.md)                                       | `AUD-0001-m0005` | 개발·SDLC(#1~#5) 및 정책(#1~#3+클린업): 브랜치·워크트리, SDD+TDD, 시크릿, High 보안 0일 우회, 파일명            |
| [m0006-documentation-architecture.md](./m0006-documentation-architecture.md)                     | `AUD-0001-m0006` | 문서화(#1~#18): `docs/` 트리, `02.architecture` 폐지 확인, Stage 99 템플릿·Lifecycle·언어·링크·다이어그램       |
| [m0007-zero-bloat-pruning-and-native-stack.md](./m0007-zero-bloat-pruning-and-native-stack.md)   | `AUD-0001-m0007` | 네이티브 스택·외래 런타임 0건 검증, 불필요 거버넌스·역할·스킬 슬림화 후보 및 124개 항목 추적 매트릭스           |
| [m0008-four-layer-zero-trust-reverification.md](./m0008-four-layer-zero-trust-reverification.md) | `AUD-0001-m0008` | 4중 제로 트러스트 추가 검사 및 후속 5대 불변 제약(3대 폴더·2대 파일, 고자율 통제, 주기 전환, 라이브 모델) 검증  |
| [m0009-2027-01-03-antigravity-delta-audit.md](./m0009-2027-01-03-antigravity-delta-audit.md)     | `AUD-0001-m0009` | 2027.01.23 마스터 에디션 대비 신규·누락·미흡 Delta 전수 감사(4계층 샌드박스, `.worktrees` 제외, 22대 심층 항목) |

읽는 순서: `m0009`에서 2027.01.23 마스터 에디션 대비 최신 Delta 감사를 확인하고, `m0008`에서 직전 4중 추가 검사 결과를, `m0007`에서 전체 스택·슬림화·124개 추적 표를 개관한 뒤 `m0001`~`m0006`에서 영역별 근거와 충돌·조치 사항을 확인합니다.

## 적용과 확인

### 적용 방법

후속 공통 표준 반영과 저장소 특이 구현 작업(Spec·Plan·Task 및 PR)을 설계할 때 이 묶음의 `Finding ID`를 인용해 범위를 확정합니다.

### 확인 기준

```bash
npm run validate:docs
node scripts/validation/validate-cross-links.mjs
npm run validate:boundary
```

## 관계와 출처

### 관련 문서

- `requires`: [감사 참조 색인](../README.md) — Stage 90 감사 묶음 등록 색인.
- `requires`: [문서 정책](../../../00.workspace/03.process/0003-documentation.md) — 문서 소유권, 언어, 링크 규칙.
- `requires`: [수명주기 정책](../../../00.workspace/03.process/0002-document-lifecycle.md) — 감사 문서 상태 전이와 종료 규칙.
- `related`: [에이전트 거버넌스 허브](../../../../.agents/README.md) — 공통 에이전트 구성원 진입점.

### 외부 근거

외부 자료는 개별 감사 구성원 문서(`m0001`~`m0009`)의 외부 근거 절에 기록합니다.
