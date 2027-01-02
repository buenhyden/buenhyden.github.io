---
name: "diagram-patterns"
description: "Guidance for choosing and writing diagrams that clarify technical documents without adding noise. Use when a document needs a diagram or an existing diagram is reviewed."
metadata:
  title: "Diagram Patterns"
  version: "1.7.2"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-DIAGRAM-PATTERNS"
---

# Diagram Patterns

## Trigger

### When to Use

This shared skill contract owns the `diagram-patterns` procedure. `.claude/skills/diagram-patterns` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

- **Agents**: Agents routed to this Skill.
- **Paths**: `.agents/skills/diagram-patterns/SKILL.md`
- **Tasks**: Use when the skill description matches the current task.

### When Not to Use

Do not add a diagram that only repeats an already clear sentence, and do not
draw components or edges the source does not show. A diagram records a
procedure; it does not grant or execute the approval or publication it depicts.
Inside the `technical-writer` pipeline, diagram-maker loads this skill; the
pipeline's phase order and review stay with `technical-writer`.

## Procedure

### Steps

- A specific reader question the diagram answers.
- The source components or procedure, with their real events and actor
  ownership.
- The source owner selected for the task, which the surrounding document links.

Take a specific reader question and the source components or procedure. Choose
flowchart for branching decisions, sequence diagram for actor ordering, and a
small component/context diagram for boundaries. Skip a diagram that repeats an
already clear sentence. Mark uncertain edges rather than inventing components.

This example follows the review/approval boundary in the common workspace policy:

```mermaid
flowchart LR
  Draft[Draft] --> Review{Required review passes?}
  Review -->|No| Repair[Return findings to owner]
  Repair --> Draft
  Review -->|Yes| Human{Human approves this revision?}
  Human -->|No| Hold[Keep draft]
  Human -->|Yes| Approved[Approved handoff]
```

Approved handoff does not itself execute publication. Label each edge with its
real event, preserve actor ownership and show the failure route. Link the
surrounding document to the actual source owner selected for that task.

#### Drawn Diagrams

A drawn diagram follows the
[Diagram Rules](../../../docs/00.workspace/03.process/0003-documentation.md#diagram-rules).
To add or change one:

1. Pick the `type` for what the diagram shows; the rules name its section. Write or
   change the Mermaid text in the `DIAGRAM` comment first, below the text it shows.
2. Draw the SVG from it with the `diagram-design` skill where it is installed,
   or by hand from an existing SVG. Keep the same words, one accent node and
   the class colors below.
3. Look at the SVG in the light and the dark theme and check that each label
   stands beside its own line. Add the diagram to the list in the README of the
   architecture folder.
4. Run `node scripts/validation/validate-document-diagrams.mjs` and copy the
   `data-mermaid` value it prints into the SVG.

The check reads the arrows from the drawing, so the SVG and the Mermaid text keep
these forms:

- One arrow per Mermaid line, `==>` or `-->`, and `-.->` for a dashed line.
- A box is a `rect` with the class `node`, and no two boxes have the same name.
- A line is a `path` with the class `edge`, plus `dash` if dashed, made of `M`,
  `L`, `H`, `V` and `Q` in capitals. It ends on the border of a box, and an
  arrowhead is its `marker-end`.
- In a tree the lines have no arrowhead. The highest box is the parent, and a
  branch starts or ends where it meets another line; lines that only cross do
  not join.

| Part            | Theme token       | Light     | Dark      |
| :-------------- | :---------------- | :-------- | :-------- |
| Background      | `canvas`          | `#FAF8F5` | `#0B0F17` |
| Node            | `surface`         | `#FFFDFA` | `#151D2C` |
| Node border     | `control-border`  | `#78716C` | `#76879F` |
| Name            | `ink`             | `#1C1917` | `#E2E8F0` |
| Detail and edge | `ink-secondary`   | `#57534E` | `#A0AFC2` |
| Edge label      | `ink-muted`       | `#665F5A` | `#8697AE` |
| Accent node     | `accent` (border) | `#846646` | `#93B2D6` |

### Failure Handling

When the source does not establish an edge, mark it uncertain instead of
drawing it as fact. When the reader question is answered by the surrounding
sentence, drop the diagram. When rendering is unavailable, report the review as
syntax/source review only. When a traced failed review or declined approval
reaches the approved handoff, the diagram is wrong and goes back to its author
for correction.

## Outputs

### Artifacts

- A flowchart, sequence diagram or small component/context diagram whose edges
  carry their real events, whose actors keep their ownership and whose failure
  routes are shown, with uncertain edges marked.
- A review note stating whether the diagram was rendered or reviewed as
  syntax/source only. The surrounding document and its author consume both.

### Handoff

Related documents:

- `.agents/README.md`
- `.agents/governance/agent-operation.md`

## Verification

### Checks

Check the diagram against source transitions, then render it with an available
Mermaid-capable preview. Confirm labels, arrows and failure paths are legible.
If rendering is unavailable, report syntax/source review only. Trace a failed
review and a declined approval; neither may reach the approved handoff.

### Limits

Completion covers a diagram checked against source transitions, with its
failure paths traced and its rendering status reported. The surrounding
document's author keeps the diagram; in the `technical-writer` pipeline it
continues to that pipeline's technical review.
