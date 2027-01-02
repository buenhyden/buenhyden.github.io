---
title: "설계를 Spec 묶음에 둔다"
version: "0.2.0"
type: "governance/workspace-architecture-decision"
status: "draft"
owner: "architect"
updated: "2026-12-31"
artifact_id: "WS-ADR-0006"
layer: "architecture"
scope:
  subject: "workspace"
  layer: "workspace"
---

# 설계를 Spec 묶음에 둔다

## 문서 개요

### 목적과 독자

아직 구현하지 않은 설계를 따로 된 문서 단계가 아니라 그것을 만드는 Spec 묶음에 두는 이유를 기록합니다. 설계를 쓰거나
검토하는 `architect`, `architecture-reviewer`, `doc-governor`와 운영자가 읽습니다.

### 책임과 적용 범위

설계의 자리와 단계 번호 `02`를 다시 쓰지 않는 이유만 다룹니다. 설계가 필요한 때는
[구조 정책](../../03.process/0005-architecture.md), 승인과 옮기기는
[수명주기 정책](../../03.process/0002-document-lifecycle.md#architecture-promotion)이 소유합니다.

## 내용 계약

### 입력과 전제

구현한 구조는 `docs/00.workspace/02.architecture/`에 있습니다. Spec 묶음은 작업이 끝나면 지우고 Git 이력에만 남깁니다.

### 본문과 규칙

#### 현재 맥락과 결정 동인

구현 전 설계는 `docs/02.architecture/`에 있었습니다. 설계와 그것을 만드는 Spec이 다른 단계에 있어 승인, 갱신, 제거를
두 곳에서 맞춰야 했습니다. 그 폴더는 대부분 비어 있었고, 어떤 Spec에 설계가 필요했는지 답하는 자리도 없었습니다.

#### 검토한 대안

1. **설계 단계를 그대로 둔다.** 두 곳을 맞추는 일과 빈 폴더가 남습니다. 버렸습니다.
2. **설계를 `spec.md` 안에 쓴다.** 무엇을 바꾸는지와 어떻게 만드는지가 섞여, 작은 변경의 Spec도 길어집니다. 버렸습니다.
3. **설계를 묶음의 `design.md`에 쓴다(선택).**

#### 선택된 결정과 이유

구현 전 설계는 그것을 만드는 Spec 묶음의 `design.md` 하나입니다. Spec과 함께 승인하고 묶음과 함께 지웁니다. 모든 Spec은
설계가 필요한지 답하므로, 설계가 없는 것이 판단인지 누락인지 구분됩니다. 사이트와 작업 시스템의 설계가 같은 길을 갑니다.

단계 번호 `02`와 `PROD-AD`, `PROD-ADR` 번호는 다시 쓰지 않습니다. 이력과 종료 목록이 그 번호로 옛 문서를 가리키기 때문입니다.

#### 긍정적·부정적 영향 및 후속 조치

- 설계를 승인하고 지우는 일이 한 묶음에서 끝납니다.
- 여러 Spec이 쓰는 설계는 첫 묶음에 남습니다. 그 묶음은 그 설계를 쓰는 마지막 묶음과 함께, 또는 그 뒤에 지웁니다.
- 구현한 결과를 현재 구조 문서로 옮기지 않으면 묶음과 함께 사라집니다. Plan의 Promotion Map이 옮길 것을 정합니다.
- 여러 해에 걸쳐 여러 묶음이 함께 고치는 설계가 생기면 이 결정을 다시 봅니다.

## 적용과 확인

### 적용 방법

새 Spec을 쓸 때 `Design` 답을 먼저 적고, 필요하면 양식으로 `design.md`를 만듭니다.

### 확인 기준

`node scripts/validation/audit-package-coherence.mjs --check`가 `Design` 답과 설계의 승인을 확인합니다.
`node scripts/validation/validate-document-profiles.mjs --check`가 끝난 번호를 다시 쓰는 문서를 거부합니다.

## 관계와 출처

### 관련 문서

- `requires`: [Workspace Architecture Policy](../../03.process/0005-architecture.md) — 설계가 필요한 때를 정합니다.
- `requires`: [Document Lifecycle Policy](../../03.process/0002-document-lifecycle.md) — 승인, 옮기기와 종료를 정합니다.
- `defines`: [변경 묶음 안내](../../../03.specs/README.md) — 설계가 놓이는 자리입니다.

### 외부 근거

외부 자료를 따르지 않습니다. 이 저장소의 문서와 이력에서 확인한 사실을 따릅니다.
