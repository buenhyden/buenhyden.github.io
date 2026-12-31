---
title: "Report Example: docs-upkeep"
version: "1.0.0"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2027-01-01"
skill: "docs-upkeep"
scope:
  subject: "workspace"
  layer: "agent"
adoption: "Operator approval to activate the docs-upkeep Skill (2027-01-01)"
---

# Report Example: docs-upkeep

## 문서 개요

### 목적과 독자

For a session that writes its first report and wants to see how much is enough.

### 책임과 적용 범위

One made-up case. It names no document of this repository.

## 내용 계약

### 입력과 전제

Read the [form](../assets/report.md) first.

### 본문과 규칙

#### When To Read This

When the [form](../assets/report.md) alone does not show how much to write.

##### Example

```markdown
# Documents of the build, 2026-03-02

The release guide cannot be followed: its third step waits for the fifth. The build guide
names an old Node version, and one document describes a server that is gone.

Read: 4 of 61 documents, the ones about building and releasing; none was in order. Not
read: the user guide, which had no sign and no changed code.

| Document              | Problem, with `file:line` on both sides                                         | Decision                                          | Where |
| --------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------- | ----- |
| `guide/build.md`      | Line 12 asks for Node 20 / `.nvmrc:1` and the workflow take 24                  | Correct                                           | Both  |
| `guide/build.md`      | Lines 40 to 95 repeat the options of the tool / `build --help` prints them      | Shorten                                           | Here  |
| `guide/release.md`    | Step 3 waits for the tag that step 5 makes / `jobs/release:31` makes it first   | Correct                                           | Here  |
| `guide/deploy-old.md` | Describes a server that `infra/` no longer has; the note on backups still holds | Retire, after the note moved to `guide/backup.md` | Here  |

## Needs your answer

| Subject                | Choice                                                                       | Recommended                                         |
| ---------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------- |
| `guide/deploy-old.md`  | Remove or keep                                                               | Remove; its one valid note has a new home           |
| Who approves a release | `guide/release.md:8` says the team lead, `CONTRIBUTING.md:30` any maintainer | Any maintainer, as the last five releases were done |

## For the template

- Its build guide names a Node version by hand although `.nvmrc` holds it: issue 41

## Would keep it away

- Versions written by hand, three times: a line in the review list, "a version stands in
  one file and is linked"

## Tried, and not checked

- `build --help` and the three commands of the build guide ran in a copy.
- The steps of the release were read, not run.
```

## 적용과 확인

### 적용 방법

Compare the length and the evidence of your report with it. Copy no sentence.

### 확인 기준

Your report lets the operator decide without opening the documents.

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Form](../assets/report.md)

### 외부 근거

No external source applies.
