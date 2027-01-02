---
title: "Skill 라이브러리"
version: "2.11.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# Skill 라이브러리

## 문서 개요

### 목적과 독자

이 저장소의 공통 Skill 구성원을 찾는 유일한 사람용 색인입니다. 각 Skill은
공급자 중립 재사용 절차이며 실제 실행 전에 해당 폴더의 `SKILL.md`를 읽습니다.
[역할](../roles/README.md), [범위](../governance/scopes.md),
[공통 정책](../governance/README.md)과 현재 Task 증거를 대신하지 않습니다.
Skill 본문의 승인·수용·증거·Task 같은 거버넌스 용어는
[Repository Vocabulary](../knowledge/glossary.md)의 정의를 따르며, Skill이 새 의미를 정하지 않습니다.

### 책임과 적용 범위

포함:

- 저장소에 속한 재사용 절차와 이를 지원하는 전문 패턴
- 활성 오케스트레이터와 지원 Skill 구성원 안내
- 원본 폴더와 공급자 노출 경로의 관계

제외:

- 공급자별 Skill 본문 복사본과 역할 행동의 재정의
- 쓰기·승인·공개 경계의 변경
- Task별 임시 절차와 실행 결과·평가 증거의 저장

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

각 직계 하위 폴더가 하나의 Skill을 보관하는 평평한 구조입니다. 구성원은 아래 표에서
실제 폴더로 이동해 확인합니다. 폴더 내부 자원·명명·메타데이터의 정확한 계약은
[하네스 정책](../governance/harness.md)과 [Stage 99](../../docs/99.templates/README.md)가 소유합니다.

| Path                                                                   | Purpose                                     |
| :--------------------------------------------------------------------- | :------------------------------------------ |
| [code-reviewer/](./code-reviewer/)                                     | 활성 오케스트레이터                         |
| [fullstack-website/](./fullstack-website/)                             | 활성 오케스트레이터                         |
| [technical-writer/](./technical-writer/)                               | 활성 오케스트레이터                         |
| [test-automation/](./test-automation/)                                 | 활성 오케스트레이터                         |
| [content-package-audit/](./content-package-audit/)                     | 공개 콘텐츠·발행 지원                       |
| [public-boundary-check/](./public-boundary-check/)                     | 공개 콘텐츠·발행 지원                       |
| [publication-pull-request-review/](./publication-pull-request-review/) | 공개 콘텐츠·발행 지원                       |
| [static-export-verification/](./static-export-verification/)           | 공개 콘텐츠·발행 지원                       |
| [code-example-patterns/](./code-example-patterns/)                     | 문서·운영 지원                              |
| [diagram-patterns/](./diagram-patterns/)                               | 문서·운영 지원                              |
| [information-architecture/](./information-architecture/)               | 문서·운영 지원                              |
| [docs-upkeep/](./docs-upkeep/)                                         | 문서·운영 지원 (`doc-hygiene-auditor` 별칭) |
| [template-feedback/](./template-feedback/)                             | 문서·운영 지원                              |
| [request-codification-review/](./request-codification-review/)         | 문서·운영 지원 (주간 요청→하네스 전환 검토) |
| [context-handoff-validation/](./context-handoff-validation/)           | 개발·QA·보안 지원                           |
| [component-patterns/](./component-patterns/)                           | 개발·QA·보안 지원                           |
| [mocking-strategy/](./mocking-strategy/)                               | 개발·QA·보안 지원                           |
| [refactoring-catalog/](./refactoring-catalog/)                         | 개발·QA·보안 지원                           |
| [test-design-patterns/](./test-design-patterns/)                       | 개발·QA·보안 지원                           |
| [vulnerability-patterns/](./vulnerability-patterns/)                   | 개발·QA·보안 지원                           |

초안(draft) Skill은 현재 없습니다.

평가의 대표 PASS 범위는 [평가 증거](../evaluations/README.md)와 그 결과 소유자가
독립적으로 관리하며, 이 구성원 목록 전체가 평가됐다는 뜻이 아닙니다.

##### Owners

Provider Discovery and Exposure:

Codex와 Antigravity는 이 실제 공통 루트를 직접 사용하며, 각 Skill은 Codex 네이티브 메타데이터 `agents/openai.yaml`을 포함합니다. Claude는 Windows 이식성을 위해 심볼릭 링크 대신 `scripts/setup/materialize-skill-provider-links.mjs`가 생성하고 검증하는 결정론적 렌더링 미러 복사본(`.claude/skills/<name>`)을 사용하며 미러를 직접 편집하지 않습니다. 공급자 전용 사본인 `.codex/skills`는 만들지 않습니다. 발견·실제 호출·승인은 별도 증거이며 파일 존재만으로 호출을 입증할 수 없습니다.

공급자별 지원과 명시적 호출 조건은 [Codex](../../.codex/provider.md)와
[Claude](../../.claude/provider.md)에서 확인합니다. 기존 `status`와 `artifact_id`는
저장소 확장이므로 휴대 가능한 규격과의 엄격한 일치를 주장하지 않습니다.

- [에이전트 운영](../governance/agent-operation.md)
- [하네스 정책](../governance/harness.md)
- [런타임 검증 수준](../governance/runtime-coverage.md)
- [범위](../governance/scopes.md)

## 적용과 확인

### 적용 방법

이 영역을 사용하거나 수정할 때 아래 이름·배치 규칙과 확인 기준의 검증을 따릅니다.

Naming and Layout:

원본의 폴더 이름과 `name`, 대문자 `SKILL.md`, 식별자와 지원 파일 허용 범위는
[하네스 정책](../governance/harness.md) 및 Registry의 `governance/skill` 바인딩으로
확인합니다. 추가 전에 기존 절차와 중복 여부를 조사하고 구성원 변경은 공급자 투영·검증·
관련 평가 증거와 함께 검토합니다.

번들의 전용 헬퍼·사례는 해당 Skill이 소유하고 기존 게이트는 선택·집계합니다.
`SKILL.md`에서 참조 문서와 정적 import를 거쳐 도달할 수 있어야 하며,
코드의 사례 경로는 `// skill-resource: <상대경로>`로 명시할 수 있습니다.
발견 검사는 파일을 실행하지 않습니다. 정적 JavaScript 참조는 확장자를 포함한
명시 파일명을 사용하며, 동적 경로와 CommonJS 확장자·디렉터리 추론은 미해결로 보고합니다. 중첩 문서의 로컬 스크립트 참조는 링크 또는
`./`·`../` 경로로 명시해 저장소 명령 예제와 구별합니다.

- [공통 진입점](../README.md)
- [역할](../roles/README.md)
- [공통 정책](../governance/README.md)

### 확인 기준

[품질 정책](../../docs/00.workspace/04.quality/0002-quality.md)이 범위별 검증을 선택합니다.
구성원·원본·공급자 연결의 일치를 검사하고 실제 실행 증거는 소유 Task에 남깁니다.

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
```

Skill은 Registry의 `governance/skill` 프로필을 따르며 수명주기 상태는 draft, in-review,
active, deprecated, superseded, retired입니다.

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
