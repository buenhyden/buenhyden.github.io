import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  captureEvent,
  sessionStatus,
} from "../../scripts/lib/runtime/session-capture.mjs";
import {
  SESSION_LIMITS,
  purgeSessions,
  readSessionRecords,
  readSessionRuntime,
  runtimePath,
  sessionStorageBytes,
} from "../../scripts/lib/runtime/session-store.mjs";
import { initializeWorkspace } from "../../scripts/lib/runtime/workspace-init.mjs";
import { workspaceLayout } from "../../scripts/lib/runtime/workspace-layout.mjs";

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
      .prepare("SELECT record, selected_content, summary FROM events")
      .all()
      .map((row) => {
        const record = JSON.parse(String(row.record));
        // The columns repeat the text, so they must lose it with the record.
        expect(row.selected_content).toBe(record.prompt ?? null);
        expect(row.summary).toBe(record.summary ?? null);
        return record;
      })
      .sort((a, b) => a.session_id.localeCompare(b.session_id))
      .map(({ session_id, prompt, summary }) => [session_id, prompt, summary]);
  } finally {
    db.close();
  }
}

const pendingFiles = () =>
  fs.readdirSync(path.join(root, ".workspace-memory/spool/capture/claude"));

/** Capture one event while the store is closed, so it waits in the spool. */
function leavePending(sessionId: string, at: number) {
  const identity = path.join(root, ".workspace-memory/identity.json");
  const active = fs.readFileSync(identity, "utf8");
  fs.writeFileSync(identity, active.replace(/"active"/u, '"maintenance"'));
  capture(sessionId, "pending", at);
  fs.writeFileSync(identity, active);
}

/** Grow the analysis file, which shares the quota, until `free` bytes remain. */
function fillStore(free: number) {
  fs.writeFileSync(workspaceLayout(root).analysisDb, "");
  const used = sessionStorageBytes(root);
  fs.truncateSync(
    workspaceLayout(root).analysisDb,
    SESSION_LIMITS.bytes - used - free,
  );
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
      // The redacted summary copies the content, so it leaves with it.
      ["old-40", undefined, undefined],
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
    // A later redelivery of the expired event is not stored as a new one.
    capture("ended", "pending", NOW + 1000);
    expect(stored()).toEqual([["today", "fresh", "fresh"]]);
  });

  it("expires a pending event of an ended session near the size limit even if the capture is refused", () => {
    initializeWorkspace(root);
    leavePending("ended", NOW - 100 * DAY);
    fillStore(SESSION_LIMITS.content / 2);
    expect(() => capture("today", "fresh", NOW)).toThrow(/quota/u);
    expect(pendingFiles()).toEqual([]);
  });

  it("purges a full store and keeps the pending event it cannot take", () => {
    const now = Date.now();
    initializeWorkspace(root);
    capture("old", "aged", now - 40 * DAY);
    leavePending("ended", now - DAY);
    // Its content is past 30 days, so it is dropped rather than kept waiting.
    leavePending("ended-40", now - 40 * DAY);
    fillStore(0);
    const purge = run("purge");
    expect([purge.status, purge.stderr]).toEqual([0, ""]);
    expect(stored()).toEqual([["old", undefined, undefined]]);
    expect(pendingFiles()).toHaveLength(1);
  });

  it("purges within the file's own pages, so a full file can still be purged", () => {
    initializeWorkspace(root);
    for (let i = 0; i < 150; i++) capture(`old-${i}`, "x", NOW - 100 * DAY + i);
    const { sessionsDb } = workspaceLayout(root);
    const before = fs.statSync(sessionsDb).size;
    purgeSessions(root, { now: NOW });
    expect(stored()).toEqual([]);
    expect(fs.statSync(sessionsDb).size).toBe(before);
  });

  it("purges and expires the other sessions when one pending file fails", () => {
    const now = Date.now();
    initializeWorkspace(root);
    capture("old", "aged", now - 40 * DAY);
    leavePending("ended", now - 100 * DAY);
    fs.mkdirSync(
      path.join(root, ".workspace-memory/spool/capture/claude/broken.jsonl"),
    );
    expect(run("purge").status).toBe(1);
    expect(stored()).toEqual([["old", undefined, undefined]]);
    expect(pendingFiles().join()).not.toContain("ended");
    const db = new DatabaseSync(workspaceLayout(root).sessionsDb, {
      readOnly: true,
    });
    // The expired event leaves no ingest row behind; only "old" has one.
    const { n } = db.prepare("SELECT count(*) AS n FROM ingest").get() as {
      n: number;
    };
    db.close();
    expect(n).toBe(1);
  });

  it("captures again in the space a purge freed in a full store", () => {
    initializeWorkspace(root);
    for (let i = 0; i < 20; i++)
      capture(`old-${i}`, "word ".repeat(3000), NOW - 100 * DAY + i);
    fillStore(0);
    capture("today", "fresh", NOW);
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
    expect(stored()[0]).toEqual(["first", undefined, undefined]);
  });

  it("purges past an observation line it cannot index and records the gap", () => {
    initializeWorkspace(root);
    const file = runtimePath(root, "observations/checks.jsonl");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const line = (id: string, at: number) =>
      JSON.stringify({
        observation_id: id,
        observed_at: new Date(at).toISOString(),
      });
    fs.writeFileSync(
      file,
      [
        line("aged", NOW - 91 * DAY),
        "null",
        "{}",
        line("no-expiry", 8.64e15),
        line("two-ids", NOW).replace("{", '{"event_id":1,'),
        line("kept", NOW),
        "",
      ].join("\n"),
    );
    expect(
      readSessionRecords(root).map(
        (record: { observation_id: string }) => record.observation_id,
      ),
    ).toEqual(["aged", "kept"]);

    capture("today", "fresh", NOW);
    const [gap, kept, ...rest] = fs
      .readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((text) => JSON.parse(text));
    expect(gap).toMatchObject({ kind: "capture-gap", gap_count: 4 });
    expect(kept.observation_id).toBe("kept");
    expect(rest).toEqual([]);
  });

  it("forgets the session of a refused pending event after 90 days", () => {
    initializeWorkspace(root);
    const spool = path.join(root, ".workspace-memory/spool/capture/claude");
    fs.mkdirSync(spool, { recursive: true });
    fs.writeFileSync(path.join(spool, "ended.jsonl"), "{}\n");
    const marked = () =>
      Object.keys(readSessionRuntime(root)).filter((key) =>
        key.includes("ended"),
      );

    capture("first", "x", NOW);
    expect(marked()).toEqual(["pending-refused:claude/ended"]);
    expect(
      sessionStatus(root, { provider: "claude", session_id: "ended" }),
    ).toMatchObject({ partial_lines: 1 });
    capture("second", "x", NOW + 89 * DAY);
    expect(marked()).toHaveLength(1);
    capture("third", "x", NOW + 90 * DAY);
    expect(marked()).toEqual([]);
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
    expect(stored()).toEqual([["old", undefined, undefined]]);
  });
});
