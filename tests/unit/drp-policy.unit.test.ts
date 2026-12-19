import { describe, expect, it } from "vitest";
import {
  loadRenderingProfiles,
  resolveTopicProfile,
} from "@/lib/content-loader";

const REPO_ROOT = process.cwd();

describe("TOPIC_PROFILE_POLICY (DRP) Pure Resolution", () => {
  it("enforces defaults and allowed profile fallbacks per topic", () => {
    const policy = loadRenderingProfiles(REPO_ROOT);
    expect(policy.policyCode).toBe("DRP");
    expect(policy.policyName).toBe("TOPIC_PROFILE_POLICY");

    const valid = resolveTopicProfile("tech", "tech-spec", policy);
    expect(valid.profile).toBe("tech-spec");
    expect(valid.fellBack).toBe(false);

    const fallback = resolveTopicProfile("tech", "critique", policy);
    expect(fallback.fellBack).toBe(true);
    expect(fallback.profile).toBe(policy.topicPolicy.tech.defaultProfile);

    const omitted = resolveTopicProfile("travel", undefined, policy);
    expect(omitted.profile).toBe(policy.topicPolicy.travel.defaultProfile);
  });
});
