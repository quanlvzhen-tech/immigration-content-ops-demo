import { describe, expect, it } from "vitest";

import { buildDemoFallback, mergePipelineResult } from "./workflow";

describe("workflow helpers", () => {
  it("creates a complete offline demo fallback", () => {
    const fallback = buildDemoFallback("新加坡 MAS 家办监管更新");

    expect(fallback.status).toBe("completed");
    expect(fallback.steps.every((step) => step.status === "completed")).toBe(true);
    expect(fallback.drafts).toHaveLength(3);
    expect(fallback.publish_records[0].status).toBe("published");
  });

  it("merges pipeline results into dashboard state", () => {
    const fallback = buildDemoFallback("加拿大移民政策更新");
    const state = mergePipelineResult(fallback);

    expect(state.activeDraft?.channel).toBe("xiaohongshu");
    expect(state.publishQueue).toHaveLength(3);
    expect(state.pipelineStatus).toBe("completed");
  });

  it("keeps generated drafts tied to compliance and source fields", () => {
    const fallback = buildDemoFallback("新加坡 MAS 家办监管更新");
    const draft = fallback.drafts[0];

    expect(draft.risk_notes.length).toBeGreaterThan(0);
    expect(draft.sources.length).toBeGreaterThan(0);
    expect(draft.platform_advice).toContain("标题");
  });
});
