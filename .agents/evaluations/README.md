---
title: "에이전트 하네스 평가 증거"
version: "2.2.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2027-01-02"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 에이전트 하네스 평가 증거

## 문서 개요

### 목적과 독자

같은 작업을 Skill 없이 실행한 결과와 Skill을 호출한 결과를 비교하고 작업 정의·출력 원문·
채점·집계 결과를 보관하는 곳입니다. 활성 하네스가 더 나은 결과를 내는지 확인하는 증거 영역이며
런타임 동작과 Skill 구성원 계약의 원본은 각 소유 문서에서 확인합니다.

### 책임과 적용 범위

대표 평가 증거, 작업·출력·점수의 관계와 갱신·검증 경로를 안내합니다.
제품 요구사항, 발행 승인, 배포나 공급자·Hook·검증 동작을 정의하지 않습니다.
원본 Skill 목록 전체를 대표 PASS 범위로 표현하거나 임시 출력을 지속 평가 증거로 대체하지 않습니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

이 폴더는 결정론적 0-토큰 회귀 골든 데이터셋(`golden-dataset.json`, 18개 사례,
`npm run eval:golden` 실행)을 보유하며, 모델 기반 하네스 비교 평가(`results.md`,
`harnesses/<name>/`)는 실제 관측 실행이 기록될 때 Stage 99 Registry의
`governance/evaluation-evidence` 프로필 배치에 따라 추가합니다.

| Path                  | Purpose                                                                     |
| :-------------------- | :-------------------------------------------------------------------------- |
| `golden-dataset.json` | 0-토큰 결정론적 하네스 회귀 평가 데이터셋(18개 사례, `npm run eval:golden`) |
| `results.md`          | 대표 결과·점수·검토 증거의 집계 색인(미생성)                                |
| `harnesses/<name>/`   | 하네스별 `task.md`·`baseline.md`·`with-skill.md`·`score.md`(미생성)         |
| `templates/`          | 작업·점수 템플릿(미생성)                                                    |

##### Owners

Local Constraints:

1. 활성 Skill 구성원은 [공통 Skill 색인](../skills/README.md)에서 확인합니다. 대응 평가가 있어도
   대표 결과만 입증합니다. 평가가 없는 활성 Skill은 실패가 아니라 공백입니다.
2. 새 평가는 실행 전에 채점 방법 하나를 고릅니다. 한 산출물의 품질·역할 위임을 채점하면
   가중 루브릭(10점 척도), 고정 합성 사례의 판정을 비교하면 사례별 기대·관찰 판정(N/N 정답)을
   씁니다. 통과 기준은 `task.md`가 정의하고 `score.md`가 기록하며, 다른 방법의 기준을 재사용하지 않습니다.
3. 점수 문서는 시행 수, 결과 신호, 채점자·기준 ID, 부분 점수 이유와 사람의 보정 상태를 기록합니다.
4. 새 대표 결과는 작업·두 출력·점수·집계 행이 모두 준비된 뒤 추가합니다.
5. 평가 뒤 Skill이 바뀌어도 평가 원문은 고치지 않습니다. 채점 대상 행동이 바뀐 결과는 `stale`로
   표시하고, 새로 실행한 평가가 기록되기 전에는 현재 계약의 근거로 인용하지 않습니다.
6. 평가 기록은 승인도 런타임 지시도 아닙니다. 새 평가 결과는 실제로 관측한 실행에서만 나옵니다.
   평가 증거는 이 폴더 하나에만 두며, 폴더 배치는 네이티브 실행 증거나 유료 모델 사용 승인을
   대신하지 않습니다.

평가 절차의 권한과 중단 조건은 [하네스 정책](../governance/harness.md)이 소유합니다.

## 적용과 확인

### 적용 방법

평가를 추가하기 전에 하네스 정책과 Skill 색인에서 현재 소유자와 작업 경계를 확인합니다.
발행 PR 하네스(`publication-pull-request-review`, `content-package-audit`,
`public-boundary-check`)가 첫 평가의 우선 대상입니다.

- [하네스 계약](../governance/harness.md)
- [활성 Skill 구성원](../skills/README.md)

### 확인 기준

평가 문서를 추가하거나 고치면 문서 형식·링크와 에이전트 연결 검사를 선택합니다.
여기에 나열된 명령은 실행 결과가 아닙니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
node scripts/validation/validate-cross-links.mjs
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
