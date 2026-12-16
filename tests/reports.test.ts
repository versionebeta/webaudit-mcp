import { describe, expect, it } from "vitest";
import {
  compareRuns,
  renderHtml,
  renderMarkdown,
  type Run,
} from "../packages/core/src/index.js";

const base: Run = {
  schemaVersion: 1,
  id: "a",
  startedAt: "",
  finishedAt: "",
  state: "completed",
  target: "https://example.com/",
  profile: "quick",
  device: "desktop",
  configHash: "same",
  pages: { attempted: 1, succeeded: 1, failed: 0 },
  checks: [],
  findings: [],
  evidence: [],
  scores: {},
  coverage: 1,
  warnings: [],
  gate: { passed: true, reasons: [] },
};
describe("reports", () => {
  it("escapes target content in offline HTML", () => {
    expect(
      renderHtml({ ...base, target: "<img src=x onerror=alert(1)>" }),
    ).not.toContain("<img");
    expect(renderHtml(base)).toContain("Content-Security-Policy");
    expect(renderMarkdown(base)).toContain("Gate: PASS");
  });
  it("does not resolve findings from missing or incomplete coverage", () => {
    const finding = {
      id: "1",
      fingerprint: "f",
      ruleId: "R",
      ruleVersion: "1",
      module: "seo" as const,
      severity: "low" as const,
      confidence: "confirmed" as const,
      url: base.target,
      selector: "title",
      title: "Title",
      expected: "Title",
      observed: "Missing",
      remediation: "Add title",
      evidenceIds: [],
    };
    const old = { ...base, findings: [finding] };
    expect(compareRuns(old, base).resolved).toEqual([]);
    const current = {
      ...base,
      checks: [
        {
          ruleId: "R",
          url: base.target,
          module: "seo" as const,
          status: "pass" as const,
        },
      ],
    };
    expect(compareRuns(old, current).resolved).toHaveLength(1);
    expect(
      compareRuns(old, { ...current, state: "partial" }).resolved,
    ).toHaveLength(0);
    expect(
      compareRuns(old, { ...current, configHash: "other" }).comparable,
    ).toBe(false);
  });
});
