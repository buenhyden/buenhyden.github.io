---
title: "Trigger Tests: content-package-audit"
version: "0.2.1"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-18"
skill: "content-package-audit"
---

# Trigger Tests: content-package-audit

## When To Read This

Read this when changing the `description`, or when the Skill edits posts or site code instead of
Stage 99 contracts.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                                                            | Expected                                                  |
| :-------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| `src/lib/posts.ts`의 PostMeta에 게시본이 안 채우는 필드가 있는 것 같은데 확인해줘 | Fires: frontmatter field boundary audit.                  |
| indexer가 만드는 route 중에 렌더링되지 않는 게 있는지 감사해줘                    | Fires: route map to component boundary audit.             |
| `config/taxonomy/tag-registry.json`의 태그 중 사이트가 라벨을 못 붙이는 게 있나?  | Fires: taxonomy boundary audit.                           |
| 들어온 발행 PR을 머지 전에 검토해줘                                               | Does not fire: that is `publication-pull-request-review`. |
