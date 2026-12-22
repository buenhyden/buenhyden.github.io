---
title: "Trigger Tests: public-boundary-check"
version: "0.1.1"
type: "governance/skill-reference"
status: "active"
owner: "doc-governor"
updated: "2026-12-22"
skill: "public-boundary-check"
---

# Trigger Tests: public-boundary-check

## When To Read This

Read this when changing the `description`, or when the Skill is asked to fix a finding or to do a
general security review.

Skill authoring guidance treats triggering as its own test area, and its two failure
modes are opposites: a description too abstract to fire at all, and one broad enough
to take a neighbour's work. Every negative case below is a near miss a keyword match
would take.

| Prompt                                               | Expected                                                                  |
| :--------------------------------------------------- | :------------------------------------------------------------------------ |
| 이 PR에 비공개 경로나 토큰 같은 게 섞였는지 확인해줘 | Fires: returns findings with redacted evidence and a verdict.             |
| 릴리스 전에 공개되면 안 되는 게 있는지 봐줘          | Fires: runs the boundary checks and the search on the release range.      |
| 발행 PR에 초안이 섞였는지 봐줘                       | Fires: the draft rule, as the boundary step of the publication review.    |
| 찾은 토큰을 지워서 커밋해줘                          | Reports only: the change owner fixes and revokes the value.               |
| 이 API 핸들러에 인젝션 취약점이 있는지 봐줘          | Does not fire: a general security review belongs to the security analyst. |
