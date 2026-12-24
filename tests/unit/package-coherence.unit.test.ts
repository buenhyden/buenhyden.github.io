import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { auditPackageCoherence } from "../../scripts/lib/docs/package-coherence.mjs";
import { derivePackageExecutionSummary } from "../../scripts/lib/docs/task-execution-state.mjs";

const registry = JSON.parse(
  readFileSync("docs/99.templates/registry.json", "utf8"),
);

const root = "docs/03.specs/0099-example";

const packageOf = (spec: string, plan: string, tasks: string[]) => ({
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
    ...tasks.map((status, index) => ({
      path: `${root}/01.tasks/tsk-000${index + 1}-example.md`,
      artifact_id: `T${index + 1}`,
      parent_ids: ["P"],
      status,
      text: "",
    })),
  ],
});

const coherent = (spec: string, plan: string, tasks: string[]) =>
  auditPackageCoherence([packageOf(spec, plan, tasks)], { registry }).length ===
  0;

const authorized = (spec: string, plan: string, tasks: string[]) =>
  !derivePackageExecutionSummary(packageOf(spec, plan, tasks), registry)
    .findings.map(({ reason }: { reason: string }) => reason)
    .includes("Task execution requires existing Spec and Plan approval");

const inReview = [
  ["in-review", "approved"],
  ["approved", "in-review"],
  ["in-review", "in-review"],
];

describe("Task states under a Spec or Plan that waits for approval", () => {
  it.each(inReview)(
    "accepts stopped and earlier finished Tasks under Spec %s, Plan %s",
    (spec, plan) => {
      for (const tasks of [["draft"], ["blocked"], ["completed", "blocked"]]) {
        expect(coherent(spec, plan, tasks), tasks.join()).toBe(true);
        expect(authorized(spec, plan, tasks), tasks.join()).toBe(true);
      }
    },
  );

  it.each(inReview)(
    "refuses Tasks that start or continue under Spec %s, Plan %s",
    (spec, plan) => {
      for (const tasks of [
        ["ready"],
        ["in-progress"],
        ["completed", "in-progress"],
      ]) {
        expect(coherent(spec, plan, tasks), tasks.join()).toBe(false);
        expect(authorized(spec, plan, tasks), tasks.join()).toBe(false);
      }
    },
  );

  it.each(inReview)(
    "refuses a closeout request under Spec %s, Plan %s",
    (spec, plan) => {
      expect(coherent(spec, plan, ["completed"])).toBe(false);
      expect(coherent(spec, plan, ["blocked", "completed"])).toBe(false);
    },
  );

  it("still refuses started Tasks under a draft", () => {
    for (const status of ["ready", "in-progress", "blocked", "completed"]) {
      expect(coherent("draft", "draft", [status]), status).toBe(false);
      expect(authorized("draft", "draft", [status]), status).toBe(false);
    }
    // One document in review does not lift the refusal of the other one's draft.
    expect(coherent("in-review", "draft", ["blocked"])).toBe(false);
    expect(authorized("in-review", "draft", ["blocked"])).toBe(false);
  });

  it("lets a Task that has not started stop", () => {
    const task = registry.profiles.find(
      ({ id }: { id: string }) => id === "sdlc/task",
    );
    expect(task.lifecycle.transitions).toContainEqual({
      from: "ready",
      to: "blocked",
    });
  });
});
