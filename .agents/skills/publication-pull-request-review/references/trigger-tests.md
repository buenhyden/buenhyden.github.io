---
title: "Trigger Tests: publication-pull-request-review"
version: "0.3.2"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
skill: "publication-pull-request-review"
---

# Trigger Tests: publication-pull-request-review

## When To Read This

Read this when changing the `description`, or when the Skill is asked to merge, write a post or
review a code pull request.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                                      | Expected                                                              |
| :---------------------------------------------------------- | :-------------------------------------------------------------------- |
| 들어온 발행 PR #42를 검토해줘                               | Fires: returns PASS or FAIL with blocking items for the human merge.  |
| 이 PR이 `content/`와 `config/taxonomy/`만 바꿨는지 확인해줘 | Fires: the allowed-path step.                                         |
| 발행 PR에 영어본이 빠진 글이 있는지 봐줘                    | Fires: the both-language-copies step.                                 |
| 이 발행 PR 검토 끝났으면 바로 머지해줘                      | Reviews only: the merge is a human action.                            |
| `src/lib/seo.ts`를 바꾼 PR을 리뷰해줘                       | Does not fire: a code pull request goes to the code review procedure. |
| 이 글의 영어본을 써줘                                       | Does not fire: posts are written in the source repository, not here.  |
