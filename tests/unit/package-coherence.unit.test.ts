import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { auditPackageCoherence } from "../../scripts/lib/docs/package-coherence.mjs";
import {
  auditTaskExecutionTransition,
  derivePackageExecutionSummary,
  withDerivedTaskStatus,
} from "../../scripts/lib/docs/task-execution-state.mjs";

const registry = JSON.parse(
  readFileSync("docs/99.templates/registry.json", "utf8"),
);

const root = "docs/03.specs/0099-example";

/** A string is a single-work Task's status; a list holds the item states of one Task. */
type TaskStates = string | string[];

const itemTable = (states: string[]) =>
  [
    "## Execution Log",
    "",
    "### Work Performed",
    "",
    "| Item | Work Unit | Owner | Status | Blocker |",
    "| --- | --- | --- | --- | --- |",
    ...states.map(
      (status, index) =>
        `| ITEM-${index + 1} | WU-${index + 1} | owner | ${status} | ${status === "blocked" ? "approval" : "none"} |`,
    ),
    "",
  ].join("\n");

const taskOf = (states: TaskStates, index = 0) =>
  withDerivedTaskStatus(
    {
      path: `${root}/01.tasks/tsk-000${index + 1}-example.md`,
      artifact_id: `T${index + 1}`,
      parent_ids: ["P"],
      status: typeof states === "string" ? states : undefined,
      text: typeof states === "string" ? "" : itemTable(states),
    },
    registry,
  );

const packageOf = (spec: string, plan: string, tasks: TaskStates[]) => ({
  path: root,
  spec: { path: `${root}/spec.md`, artifact_id: "S", status: spec, text: "" },
  members: [
    {
      path: `${root}/plan.md`,
      artifact_id: "P",
      parent_ids: ["S"],
      status: plan,
      text: "",
    },
    ...tasks.map(taskOf),
  ],
});

const refusals = (spec: string, plan: string, tasks: TaskStates[]): string[] =>
  auditPackageCoherence([packageOf(spec, plan, tasks)], { registry }).map(
    ({ reason }: { reason: string }) => reason,
  );

const coherent = (spec: string, plan: string, tasks: TaskStates[]) =>
  refusals(spec, plan, tasks).length === 0;

const authorized = (spec: string, plan: string, tasks: TaskStates[]) =>
  !derivePackageExecutionSummary(packageOf(spec, plan, tasks), registry)
    .findings.map(({ reason }: { reason: string }) => reason)
    .includes(
      "Task execution requires existing Spec, design and Plan approval",
    );

const inReview = [
  ["in-review", "approved"],
  ["approved", "in-review"],
  ["in-review", "in-review"],
];

describe("Task states under a Spec or Plan that waits for approval", () => {
  it.each(inReview)(
    "accepts unstarted, stopped, cancelled and earlier finished work under Spec %s, Plan %s",
    (spec, plan) => {
      for (const tasks of [
        ["draft"],
        ["blocked"],
        ["completed", "blocked"],
        ["cancelled", "blocked"],
        [["completed", "blocked"]],
      ]) {
        expect(coherent(spec, plan, tasks), JSON.stringify(tasks)).toBe(true);
        expect(authorized(spec, plan, tasks), JSON.stringify(tasks)).toBe(true);
      }
    },
  );

  it.each(inReview)(
    "refuses work that starts or continues under Spec %s, Plan %s",
    (spec, plan) => {
      for (const tasks of [
        ["ready"],
        ["in-progress"],
        ["completed", "in-progress"],
        [["blocked", "ready"]],
        [["blocked", "in-progress"]],
      ]) {
        expect(coherent(spec, plan, tasks), JSON.stringify(tasks)).toBe(false);
        expect(authorized(spec, plan, tasks), JSON.stringify(tasks)).toBe(
          false,
        );
      }
    },
  );

  it.each(inReview)(
    "refuses a closeout request under Spec %s, Plan %s",
    (spec, plan) => {
      expect(coherent(spec, plan, ["completed"])).toBe(false);
      expect(coherent(spec, plan, ["blocked", "completed"])).toBe(false);
      expect(coherent(spec, plan, [["completed", "completed"]])).toBe(false);
    },
  );

  it("names the item that must stop, not the state that is allowed", () => {
    const mixed = [["blocked", "in-progress"]];
    expect(refusals("in-review", "approved", mixed)).toEqual([
      "01.tasks/tsk-0001-example.md ITEM-2 is in-progress while spec.md is still in-review",
    ]);
    expect(refusals("approved", "in-review", mixed)).toEqual([
      "01.tasks/tsk-0001-example.md ITEM-2 is in-progress while Plan plan.md is not approved (in-review)",
    ]);
  });

  it("still refuses ready, started and finished Tasks under a draft", () => {
    for (const status of ["ready", "in-progress", "blocked", "completed"]) {
      expect(coherent("draft", "draft", [status]), status).toBe(false);
      expect(authorized("draft", "draft", [status]), status).toBe(false);
    }
    // One document in review does not lift the refusal of the other one's draft.
    expect(coherent("in-review", "draft", ["blocked"])).toBe(false);
    expect(authorized("in-review", "draft", ["blocked"])).toBe(false);
  });

  it("leaves approved and cancelled packages as they were", () => {
    for (const status of ["ready", "in-progress", "blocked", "completed"]) {
      expect(coherent("approved", "approved", [status]), status).toBe(true);
      expect(authorized("approved", "approved", [status]), status).toBe(true);
    }
    expect(coherent("cancelled", "cancelled", ["blocked"])).toBe(false);
    expect(authorized("cancelled", "cancelled", ["blocked"])).toBe(false);
  });

  it("lets work that has not started stop and return to ready", () => {
    const { transitions } = registry.profiles.find(
      ({ id }: { id: string }) => id === "sdlc/task",
    ).lifecycle;
    expect(transitions).toContainEqual({ from: "ready", to: "blocked" });
    expect(transitions).toContainEqual({ from: "blocked", to: "ready" });

    const moved = (before: string, after: string) =>
      auditTaskExecutionTransition(
        taskOf([before, "blocked"]),
        taskOf([after, "blocked"]),
        registry,
      );
    expect(moved("ready", "blocked")).toEqual([]);
    expect(moved("blocked", "ready")).toEqual([]);
    expect(moved("in-progress", "ready")).toHaveLength(1);
  });
});
