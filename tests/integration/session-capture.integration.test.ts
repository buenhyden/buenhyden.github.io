import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { captureEvent } from "../../scripts/lib/runtime/session-capture.mjs";
import { initializeWorkspace } from "../../scripts/lib/runtime/workspace-init.mjs";

const DAY = 86_400_000;
const NOW = Date.parse("2027-01-15T00:00:00.000Z");
const cli = path.resolve("scripts/ops/session-capture.mjs");
let root: string;

const capture = (sessionId: string, prompt: string, at: number) =>
  captureEvent({
    root,
    provider: "claude",
    kind: "prompt",
    sessionId,
    prompt,
    now: new Date(at),
  } as Parameters<typeof captureEvent>[0]);

function stored() {
  const db = new DatabaseSync(
    path.join(root, ".workspace-memory/sessions.sqlite3"),
    { readOnly: true },
  );
  try {
    return db
      .prepare("SELECT record FROM events")
      .all()
      .map((row) => JSON.parse(String(row.record)))
      .sort((a, b) => a.session_id.localeCompare(b.session_id))
      .map(({ session_id, prompt, summary }) => [session_id, prompt, summary]);
  } finally {
    db.close();
  }
}

const run = (...args: string[]) =>
  spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });

beforeEach(() => {
  root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "session-capture-")),
  );
  fs.mkdirSync(path.join(root, ".git"));
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe("session capture store", () => {
  it("redacts secrets and personal data before writing", () => {
    initializeWorkspace(root);
    capture("a", "goal password=hunter2value someone@example.com", NOW);
    const text = "goal password=[REDACTED] [REDACTED]";
    expect(stored()).toEqual([["a", text, text]]);
  });

  it("drops content after 30 days and the event after 90 on an ordinary capture", () => {
    initializeWorkspace(root);
    capture("old-100", "aged", NOW - 100 * DAY);
    capture("old-40", "aged", NOW - 40 * DAY);
    capture("old-5", "recent", NOW - 5 * DAY);
    capture("today", "fresh", NOW);
    expect(stored()).toEqual([
      // The contract keeps the redacted summary for 90 days.
      ["old-40", undefined, "aged"],
      ["old-5", "recent", "recent"],
      ["today", "fresh", "fresh"],
    ]);
  });

  it("expires an event left pending by a session that never captured again", () => {
    initializeWorkspace(root);
    const identity = path.join(root, ".workspace-memory/identity.json");
    const spool = path.join(root, ".workspace-memory/spool/capture/claude");
    const active = fs.readFileSync(identity, "utf8");
    fs.writeFileSync(identity, active.replace('"active"', '"maintenance"'));
    capture("ended", "pending", NOW - 100 * DAY);
    expect(fs.readdirSync(spool)).toEqual(["ended.jsonl"]);
    fs.writeFileSync(identity, active);

    capture("today", "fresh", NOW);
    expect(fs.readdirSync(spool)).toEqual([]);
    expect(stored()).toEqual([["today", "fresh", "fresh"]]);
  });

  it("purges at most once a day", () => {
    initializeWorkspace(root);
    capture("first", "x", NOW - 30 * DAY - 1000);
    // The first capture purged; 23 hours on nothing is due, a day on it is.
    capture("second", "x", NOW - 2000);
    capture("third", "x", NOW + 23 * 3_600_000);
    expect(stored()[0]).toEqual(["first", "x", "x"]);
    capture("fourth", "x", NOW + DAY);
    expect(stored()[0]).toEqual(["first", undefined, "x"]);
  });

  it("is created only by enable and can be purged by command", () => {
    expect(() => capture("a", "x", NOW)).toThrow();
    expect(fs.existsSync(path.join(root, ".workspace-memory"))).toBe(false);
    expect(run("purge").status).toBe(1);
    expect(run().status).toBe(2);
    expect(fs.existsSync(path.join(root, ".workspace-memory"))).toBe(false);

    const enabled = run("enable");
    expect(enabled.stderr).toBe("");
    expect(JSON.parse(enabled.stdout).state).toBe("active");
    expect(run("enable").stderr).toContain("TARGET_COLLISION");

    capture("old", "x", Date.now() - 40 * DAY);
    expect(JSON.parse(run("purge").stdout)).toMatchObject({
      content_expired: 1,
      metadata_deleted: 0,
    });
    expect(stored()).toEqual([["old", undefined, "x"]]);
  });
});
