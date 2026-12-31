---
title: "Project Notes: template-feedback"
version: "0.1.2"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
skill: "template-feedback"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval of the template-feedback Skill (2026-12-31)"
---

# Project Notes: template-feedback

## 문서 개요

### 목적과 독자

이 저장소에서 `template-feedback`을 실행하는 세션이 읽습니다. 저장소마다 다른 내용만
적습니다.

### 책임과 적용 범위

모든 저장소에 같은 목적, 절차, 권한, 켜기와 끄기는 [SKILL.md](../SKILL.md)가
소유합니다. 이곳에 옮겨 적지 않습니다.

## 내용 계약

### 입력과 전제

[SKILL.md](../SKILL.md)를 먼저 읽습니다. 명령은 저장소 뿌리에서 실행합니다.

### 본문과 규칙

#### When To Read This

등록을 시작하기 전, 그리고 운영자가 켜거나 끄라고 할 때 읽습니다.

##### 명령

이 저장소에는 Python이 없어 스크립트를 Node로 만들었습니다.

```bash
node .agents/skills/template-feedback/scripts/template-feedback.mjs status
node .agents/skills/template-feedback/scripts/template-feedback.mjs record
node .agents/skills/template-feedback/scripts/template-feedback.mjs on <owner/name>
node .agents/skills/template-feedback/scripts/template-feedback.mjs off
```

##### 이 저장소의 사정

| 항목            | 내용                                                                                                                                                                                           |
| :-------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 템플릿과의 관계 | 템플릿으로 시작하지 않았습니다. 폴더 구조와 문서 체계만 비슷합니다. 어느 판에서 가져왔는지는 기록이 없습니다                                                                                   |
| 볼 곳           | `.agents`, `.claude`, `.codex`, `.github`, `scripts`, `docs/00.workspace`, `docs/99.templates`. 템플릿의 `scripts/harness`가 하는 일은 여기서 `scripts/lib/runtime`과 `scripts/ops`에 있습니다 |
| 근거가 남는 곳  | 병합된 PR의 본문, 커밋 메시지, `docs/03.specs`의 Task                                                                                                                                          |
| 특히 볼 것      | Windows에서만 나는 문제, 훅이 Node로 도는 데서 생기는 문제, TypeScript 7과 Oxlint·Oxfmt, 정적 사이트의 빌드와 배포, 한국어와 영어 문서, 공개 저장소의 비공개 내용 검사                         |
| 뺄 것           | 글, 화면, 검색 색인, 디자인 시스템의 문제. 디자인 시스템의 문제는 그 저장소에 등록합니다                                                                                                       |
| 공개 여부       | 공개 저장소입니다. 템플릿은 공개가 아닐 수 있으므로 그 이름과 이슈의 내용을 이 저장소의 커밋, PR, 이슈에 적지 않습니다. 운영자의 개인정보와 이전 직장에 관한 내용도 이슈에 적지 않습니다       |
| 기록            | `.workspace/template-feedback.json`. Git이 무시하므로 병합할 것이 없고, 이 파일이 있는 컴퓨터에서만 알림이 나옵니다                                                                            |
| 시험            | `npm run test:unit`이 Skill의 시험도 실행합니다                                                                                                                                                |

##### 확인하는 방법

- 후보는 템플릿의 최신 배포본을 임시 폴더에 받아 재현합니다. 배포본에는 시험이 빠져
  있으므로, 쓰이지 않는 코드인지 볼 때는 개발 브랜치도 함께 봅니다.
- 템플릿에 이미 규칙이 있는지 정책 문서도 찾아봅니다. 코드만 보면 이미 정해진 일을
  다시 등록하기 쉽습니다.

## 적용과 확인

### 적용 방법

[SKILL.md](../SKILL.md)의 각 단계에서 위 표의 해당 줄을 따릅니다.

### 확인 기준

```bash
npm run test:unit
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [유지보수 정책](../../../../docs/00.workspace/06.maintenance/0001-maintenance.md)

### 외부 근거

외부 자료를 따르지 않습니다.
