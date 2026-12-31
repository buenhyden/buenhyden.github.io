---
title: "사고 기록 색인"
version: "2.4.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-31"
layer: "operations"
scope:
  subject: "workspace"
  layer: "workspace"
adoption: "Operator request to follow the common document contract (2026-12-23)"
---

# 사고 기록 색인

## 문서 개요

### 목적과 독자

사이트나 배포의 실제 사고 사실(`incident.md`)과 사후 분석(`postmortem.md`)을 찾는 곳입니다.
독자는 사고를 확인하려는 사람과 `incident-response-commander`, `doc-writer` 역할입니다.

### 책임과 적용 범위

이 경로의 문서와 직접 자식을 안내합니다. 재발 방지 규칙은 사후 분석이 가리키는 정책이나 실행 절차가 소유합니다.

## 내용 계약

### 입력과 전제

이 폴더의 현재 파일과 아래 Owners에 연결한 소유 문서가 기준입니다. 따로 준비할 것은 없습니다.

### 본문과 규칙

#### Current Contents

##### Paths

사고 묶음은 `<year>/####-<slug>/` 폴더에 `incident.md`와 `postmortem.md`로 둡니다.

Active Documents:

현재 열린 사고 묶음은 없습니다.

Retired Documents:

종료된 사고 묶음은 없습니다.

##### Owners

Incident는 `inc-<year>-####`, Postmortem은 `inc-<year>-####-PM` ID를 가집니다. 번호는 해마다 `0001`에서 시작합니다. Incident는 `open`, `investigating`,
`mitigated`, `resolved`, `closed` 상태를, Postmortem은 `draft`, `in-review`, `published`, `superseded` 상태를 씁니다. 시간은 UTC 오프셋을 가진
ISO 8601로 적고, 모르는 원인은 모른다고 남깁니다.

- [사고 템플릿](../../99.templates/02.templates/05.operations/incident.template.md)
- [사후 분석 템플릿](../../99.templates/02.templates/05.operations/postmortem.template.md)

## 적용과 확인

### 적용 방법

운영자가 사고를 선언하면 `incident.md`와 `draft` 상태의 `postmortem.md`를 함께 만듭니다. 영향, 심각도, 탐지, 대응 역할, 완화는 `incident.md`에 기록합니다. 안정화 뒤 비난 없는 원인 분석과
담당자, 기한, 검증 기준을 가진 조치를 `postmortem.md`에 기록합니다.

- [운영 루트](../README.md)
- [실행 절차](../03.runbooks/README.md)

### 확인 기준

사고는 회복되면 `resolved`, 사후 분석이 `published`가 되고 조치가 모두 닫히고 되풀이할 규칙을 정책이나 실행 절차로 옮기면 `closed`입니다. 그 뒤 한 묶음으로 단계를 떠납니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
```

## 관계와 출처

### 관련 문서

함께 읽을 문서는 위의 Owners와 적용 방법에서 연결합니다.

### 외부 근거

외부 자료를 따르지 않습니다. 규칙은 연결한 저장소 문서가 소유합니다.
