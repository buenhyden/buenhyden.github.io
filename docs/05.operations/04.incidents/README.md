---
title: "사고 기록 색인"
version: "2.0.0"
type: "common/stage-readme"
status: "active"
owner: "doc-governor"
updated: "2026-12-15"
layer: "operations"
---

# 사고 기록 색인

## Responsibility

### Purpose

사이트나 배포의 실제 사고 사실(`incident.md`)과 사후 분석(`postmortem.md`)을 찾는 곳입니다.
독자는 사고를 확인하려는 사람과 `incident-response-commander`, `doc-writer` 역할입니다.

### Excluded Responsibilities

이 경로의 문서와 직접 자식을 안내합니다. 재발 방지 규칙은 사후 분석이 가리키는 정책이나 실행 절차가 소유합니다.

## Current Contents

### Paths

사고 묶음은 `<year>/####-<slug>/` 폴더에 `incident.md`와 `postmortem.md`로 둡니다.

Active Documents:

현재 열린 사고 묶음은 없습니다.

Completed Documents:

종료된 사고 묶음은 없습니다.

### Owners

Incident는 `inc-<year>-####`, Postmortem은 `inc-<year>-####-PM` ID를 가집니다. Incident는 `detected`, `investigating`,
`mitigated`, `resolved` 상태를, Postmortem은 `draft`, `in-review`, `published` 상태를 씁니다. 시간은 UTC 오프셋을 가진
ISO 8601로 적고, 모르는 원인은 모른다고 남깁니다.

- [사고 템플릿](../../99.templates/02.templates/05.operations/incident.template.md)
- [사후 분석 템플릿](../../99.templates/02.templates/05.operations/postmortem.template.md)

## Usage

### Entry Points

사고가 생기면 영향, 심각도, 탐지, 대응 역할, 완화를 `incident.md`에 기록합니다. 안정화 뒤 비난 없는 원인 분석과
담당자, 기한, 검증 기준을 가진 조치를 `postmortem.md`에 기록합니다.

- [운영 루트](../README.md)
- [실행 절차](../03.runbooks/README.md)

### Checks

사고와 사후 분석은 `resolved`와 `published`가 되고 조치가 닫힌 뒤 한 묶음으로 단계를 떠납니다.

```bash
node scripts/validation/validate-document-profiles.mjs --check
```
