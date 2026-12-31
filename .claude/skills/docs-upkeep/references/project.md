---
title: "Project Notes: docs-upkeep"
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

# Project Notes: docs-upkeep

## 문서 개요

### 목적과 독자

For the session that runs `docs-upkeep` in this repository.

### 책임과 적용 범위

Only what differs between repositories. The procedure stands in [SKILL.md](../SKILL.md)
and is not repeated here.

## 내용 계약

### 입력과 전제

Read [SKILL.md](../SKILL.md) first. Commands run from the repository root.

### 본문과 규칙

#### When To Read This

Before the survey, and again before a change is made.

##### Survey

This repository uses no Python, so the survey and its test are written for Node. They
ask Git once for all ignored names, and look up no name outside the repository or behind
a link.

```bash
node .agents/skills/docs-upkeep/scripts/docs-survey.mjs . --skip content --skip docs/99.templates/02.templates --skip config/templates --skip CHANGELOG.md --skip .agents/agents --skip .claude/agents
node .agents/skills/docs-upkeep/scripts/docs-survey.mjs --file <document>
```

Signs that are expected here:

- [repeated] The `AGENTS.md` of each working root and stage, and the Roles, share the
  sentences of their forms. The `AGENTS.md` files must each stand alone.
- [gone] `config/business/`, `.codex/skills` and `docs/02.architecture` are named because
  they must not exist. `docs/guide.md` is an example path.
- [behind] `docs/99.templates/registry.json`, the validators and
  `src/lib/content-loader.ts` change often; a text that only names them is not behind.
- [alone] Roles and trigger tests are found by name, not by a link.

##### Facts

| Subject                                                          | Here                                                                                                                                                                                                                                       |
| :--------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where documents are                                              | `docs/`, `.agents/`, `.claude/`, `.codex/`, the `AGENTS.md` and `README.md` of each root, `PRODUCT.md`, `DESIGN.md`, `RTK.md`                                                                                                              |
| Loaded by every session                                          | `AGENTS.md`, `CLAUDE.md`, `RTK.md`, `.agents/README.md`, `.claude/CLAUDE.md`, `.claude/provider.md`                                                                                                                                        |
| Records, never reworded                                          | Evidence rows of a Task, a completed Task, a published postmortem or audit, the retired lists, the context of a decision record, `CHANGELOG.md` (generated) and every post under `content/`, which only a publication pull request changes |
| Forms, whose marks are meant                                     | `docs/99.templates/02.templates/`, `config/templates/`, the `assets/` of a Skill                                                                                                                                                           |
| Generated                                                        | `.claude/agents/`, `.codex/agents/` and `.agents/agents/` from the Roles and the model registry; change the source and run the generator                                                                                                   |
| The template, and what was taken from it                         | The folder layout and the document system resemble it; no record says from which edition                                                                                                                                                   |
| Where the documents ship to                                      | Nowhere. The site publishes `content/` and `public/` only, but the repository is public                                                                                                                                                    |
| Checks here                                                      | `npm run validate:docs`, `npm run format:check` and the commands of the document job in `.github/workflows/ci.yml`; `npm run test:unit` also runs the test of this Skill                                                                   |
| Commands that reach the network                                  | `npm ci`, `npm audit`, `gh`, `git fetch` and `git push`. `npm run test:e2e` and `npm run quality:gate` are heavy and need the operator's word                                                                                              |
| Who owns a fact                                                  | The policy routing table of the [operation policy](../../../../.agents/governance/agent-operation.md#policy-routing), and the owner in the header of a document                                                                                       |
| When a document is corrected in place, reviewed again or removed | [Document lifecycle](../../../../docs/00.workspace/03.process/0002-document-lifecycle.md)                                                                                                                                                  |
| What needs the user first                                        | What the [approval policy](../../../../docs/00.workspace/04.quality/0003-approval.md) names, a new meaning of a policy, the removal of a document and the acceptance of a criterion                                                        |
| How a change is made and delivered                               | A local branch from `dev`, a version and date step in each governed document, a pull request into `dev`. A new meaning of a policy needs a Spec package first: [SDLC](../../../../docs/00.workspace/03.process/0001-sdlc.md#working-rules) |
| Language                                                         | Fixed for each kind of document by the [documentation policy](../../../../docs/00.workspace/03.process/0003-documentation.md#language-and-link-rules)                                                                                      |
| What must not be written                                         | Issues and texts of private repositories, the names of those that no current document here names already, the operator's personal data, former employers, products and clients                                                             |
| Improvements of the template                                     | The `template-feedback` Skill                                                                                                                                                                                                              |

## 적용과 확인

### 적용 방법

Follow the row that belongs to the step of [SKILL.md](../SKILL.md). Correct a row that is no
longer true.

### 확인 기준

```bash
npm run test:unit
node scripts/validation/validate-agent-imports.mjs
```

## 관계와 출처

### 관련 문서

- [SKILL.md](../SKILL.md)
- [Kinds of problems](kinds.md)

### 외부 근거

No external source applies.
