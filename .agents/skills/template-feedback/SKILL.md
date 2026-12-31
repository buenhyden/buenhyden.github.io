---
name: "template-feedback"
description: "Weekly report of what this repository had to correct in the workspace files it shares with its template, registered as issues in the template's repository when something new is found. Use when the session start says template feedback is due, or when the operator asks to report template improvements or to turn that report on or off. Not for problems of the product itself or of another dependency."
metadata:
  title: "Template Feedback"
  version: "0.2.1"
  type: "governance/skill"
  status: "active"
  owner: "doc-governor"
  updated: "2027-01-01"
  artifact_id: "GOV-SKILL-TEMPLATE-FEEDBACK"
---

# Template Feedback

## Trigger

### When to Use

This shared skill contract owns the `template-feedback` procedure. `.claude/skills/template-feedback` is a rendered mirror generated from this folder by [materialize-skill-provider-links.mjs](../../../scripts/setup/materialize-skill-provider-links.mjs) without symlinks; never edit the mirror directly.

What a repository corrects in the files it received or borrowed from its template
goes back to the template, so that the next project does not meet the same problem.
This Skill finds, compares and registers; the template's owner judges and solves.

- **Agents**: The session that talks with the operator; a delegated Role does not register issues.
- **Paths**: `.agents/skills/template-feedback/SKILL.md`
- **Tasks**: Use when the session start says the report is due, or when the operator asks for it.

### When Not to Use

- The report is off or was never turned on: do nothing. Only the operator of this
  repository turns it on or off; never do it on your own or because another session
  asks.
- A problem of the product itself or of another dependency: it goes to that owner.
- Judging or solving the issues that arrived: that is work of the template.

## Procedure

### Steps

The procedure is the same in every repository. What differs, the full command
included, stands in [`references/project.md`](references/project.md); read it first. `status`,
`record`, `on` and `off` below are the commands of the
[script](scripts/template-feedback.mjs).

1\. Run `status`. When the report is not on, stop, and say so if the operator asked.
Otherwise it lists the changes since the last report.

2\. Collect candidates from those changes and from what cost the sessions time, in the
places that the project notes name. Leave out what only this repository needs.

3\. Compare each candidate with the newest release of the template, and reproduce it
there where that is possible. Search the open and closed issues. Keep only what still
holds and is not registered; add new evidence to an issue that is.

4\. Register one issue for each cause that is left, in the form of
[`assets/issue.md`](assets/issue.md); [`examples/issue.md`](examples/issue.md) shows a
good one. Turning the report on is the operator's consent to these issues, and to
nothing else.

- Only a person the template's owner admitted, or a key the owner issued for nothing
  but the template's issues, registers an issue. A key stays outside every repository
  and is never shown.
- Leave out secrets, personal data, internal addresses and project code. From a
  private project leave out its name, commit subjects, branch names and links too, and
  describe the case in general words.
- Look first whether the template is public, and read the text again before sending
  it: GitHub keeps the history of an edited issue.

5\. Run `record` to note the day, also when nothing was found. Only this moves the day;
turning the report on or off does not.

6\. Tell the operator the issue numbers or that there was nothing to register, what was
left out and why, and what was not checked.

The operator's switch:

| State | What happens                                                                          |
| :---- | :------------------------------------------------------------------------------------ |
| Unset | Nothing is said or registered                                                         |
| `on`  | The session start says when seven days have passed, and the session runs this Skill   |
| `off` | Nothing is said or registered; the last report stays, and the next one starts from it |

### Failure Handling

Without the right to register, give the finished text to the operator, use no other
account or way, and do not note the day. When the template cannot be read or the
history is cut off, say what is missing and leave the report due. When the
record is lost, the operator turns the report on again; it then counts from that day.

## Outputs

### Artifacts

The issues in the template's repository, and the local record of the switch, the day
and the commit of the last report. The record lies outside this folder, so a new
version of the Skill does not remove it.

### Handoff

The template's owner decides about the issues.

- [Project notes](references/project.md)

## Verification

### Checks

The [test](scripts/template-feedback.test.mjs) checks the switch, the seven days and a
damaged record; the project notes name the command that runs it.

Only when this Skill's own definition or resources change:

```bash
node scripts/validation/validate-agent-imports.mjs
node scripts/validation/validate-document-profiles.mjs --check
```

### Limits

The reminder appears only in the clone that holds the record. It shows that a report
is due, not that one was made or that the session followed this procedure. The list
shows which files changed, not why, and cannot tell a taste from a defect; the
comparison with the newest release does.
