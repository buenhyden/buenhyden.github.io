import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const registry = JSON.parse(
  readFileSync("docs/99.templates/registry.json", "utf8"),
);
const POLICY = [
  "draft",
  "in-review",
  "active",
  "deprecated",
  "superseded",
  "retired",
];
const RECORD = ["draft", "in-review", "published", "superseded"];
const APPROVED = ["draft", "in-review", "approved", "cancelled", "superseded"];
const STATES: Record<string, string[]> = {
  "governance/workspace-process-policy": POLICY,
  "governance/workspace-architecture-description": POLICY,
  "governance/workspace-architecture-decision": [...POLICY, "accepted"],
  "sdlc/spec": APPROVED,
  "sdlc/design": APPROVED,
  "sdlc/plan": APPROVED,
  "sdlc/data-model": APPROVED,
  "sdlc/data-model-part": APPROVED,
  "operation/incident": [
    "open",
    "investigating",
    "mitigated",
    "resolved",
    "closed",
  ],
  "operation/postmortem": RECORD,
  "reference/audit-pack": RECORD,
  "reference/audit": RECORD,
  "reference/data-pack": RECORD,
  "reference/data": RECORD,
  "reference/research-pack": RECORD,
  "reference/research": RECORD,
};

describe("document states", () => {
  it.each(Object.entries(STATES))("%s has its states", (id, states) => {
    const profile = registry.profiles.find((item: any) => item.id === id);
    expect(profile.lifecycle.allowed).toEqual(states);
    expect(profile.frontmatter.properties.status.enum).toEqual(states);
    // Every state after the first can be reached, and each step joins two of them.
    const seen = new Set(profile.lifecycle.entry);
    for (const state of seen)
      for (const { from, to } of profile.lifecycle.transitions)
        if (from === state) seen.add(to);
    expect([...seen].sort()).toEqual(
      states.filter((state) => state !== "accepted").sort(),
    );
    // The template starts in an entry state.
    const status = /^status: "(.+)"$/mu.exec(
      readFileSync(profile.template, "utf8"),
    )?.[1];
    expect(profile.lifecycle.entry).toContain(status);
  });

  it("never reopens an active decision", () => {
    const { transitions } = registry.profiles.find(
      (item: any) => item.id === "governance/workspace-architecture-decision",
    ).lifecycle;
    expect(
      transitions
        .filter(({ from }: any) => from === "active")
        .map(({ to }: any) => to),
    ).toEqual(["deprecated", "superseded", "retired"]);
  });

  it("asks for the end of an incident when it is resolved or closed", () => {
    expect(
      registry.profiles.find((item: any) => item.id === "operation/incident")
        .frontmatter.required_by_status,
    ).toEqual({ resolved: ["resolved_at"], closed: ["resolved_at"] });
  });
});
