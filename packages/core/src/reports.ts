import type { Run } from "./schema.js";

const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function renderMarkdown(run: Run): string {
  const clean = (s: string) => s.replace(/[\r\n]/g, " ").replace(/[<>]/g, "");
  return [
    "# WebAudit report",
    "",
    "Target: " + clean(run.target),
    "State: " + run.state,
    "Gate: " + (run.gate.passed ? "PASS" : "FAIL"),
    "Pages: " + run.pages.succeeded + "/" + run.pages.attempted,
    "",
    "## Findings",
    ...run.findings.map(
      (f) =>
        "- **" +
        f.ruleId +
        "** (" +
        f.severity +
        ") " +
        clean(f.title) +
        " — " +
        clean(f.url),
    ),
    "",
    "## Limitations",
    ...run.warnings.map((w) => "- " + clean(w)),
  ].join("\n");
}
export function renderHtml(run: Run): string {
  const rows = run.findings
    .map(
      (f) =>
        "<article><h2>" +
        escape(f.title) +
        "</h2><p>" +
        escape(f.ruleId + " · " + f.severity + " · " + f.confidence) +
        "</p><p>" +
        escape(f.url + " " + f.selector) +
        "</p><p>" +
        escape(f.remediation) +
        "</p></article>",
    )
    .join("");
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WebAudit report</title><style>body{font:16px/1.5 system-ui;color:#17233c;background:#f4f6fa;max-width:900px;margin:2rem auto;padding:0 1rem}article{background:white;border:1px solid #ccd4e1;border-radius:12px;padding:1rem;margin:1rem 0}h1,h2{color:#152849}h2{font-size:1.2rem}</style></head><body><main><h1>WebAudit report</h1><p>' +
    escape(run.target) +
    "</p><p>Gate: " +
    (run.gate.passed ? "PASS" : "FAIL") +
    " · " +
    escape(run.state) +
    "</p><h2>Findings</h2>" +
    (rows || "<p>No findings recorded.</p>") +
    "<h2>Limitations</h2>" +
    run.warnings.map((w) => "<p>" + escape(w) + "</p>").join("") +
    "</main></body></html>"
  );
}
export function compareRuns(baseline: Run, current: Run) {
  if (
    baseline.schemaVersion !== current.schemaVersion ||
    baseline.configHash !== current.configHash
  )
    return {
      comparable: false,
      introduced: [],
      resolved: [],
      persistent: [],
      reason: "Incompatible configuration",
    };
  const old = new Set(baseline.findings.map((f) => f.fingerprint));
  const now = new Set(current.findings.map((f) => f.fingerprint));
  const checked = new Set(current.checks.map((c) => c.ruleId + " " + c.url));
  return {
    comparable: true,
    introduced: current.findings.filter((f) => !old.has(f.fingerprint)),
    resolved: baseline.findings.filter(
      (f) =>
        !now.has(f.fingerprint) &&
        checked.has(f.ruleId + " " + f.url) &&
        current.state === "completed",
    ),
    persistent: current.findings.filter((f) => old.has(f.fingerprint)),
  };
}

export function renderJunit(run: Run): string {
  const cases = run.checks
    .map(
      (c) =>
        '<testcase classname="' +
        escape(c.module) +
        '" name="' +
        escape(c.ruleId + " " + c.url) +
        '">' +
        (c.status === "fail"
          ? '<failure message="Rule failed"/>'
          : c.status !== "pass"
            ? '<skipped message="' + escape(c.status) + '"/>'
            : "") +
        "</testcase>",
    )
    .join("");
  return (
    '<?xml version="1.0" encoding="UTF-8"?><testsuite name="WebAudit" tests="' +
    run.checks.length +
    '" failures="' +
    run.checks.filter((c) => c.status === "fail").length +
    '">' +
    cases +
    "</testsuite>"
  );
}

export function applyBaseline(baseline: Run, current: Run): Run {
  const diff = compareRuns(baseline, current);
  if (!diff.comparable) {
    current.state = "partial";
    current.gate = {
      passed: false,
      reasons: [...current.gate.reasons, "Incompatible baseline"],
    };
    return current;
  }
  const introduced = diff.introduced.filter(
    (f) =>
      f.confidence === "confirmed" && ["high", "critical"].includes(f.severity),
  );
  const reasons = introduced.map((f) => "New " + f.ruleId + " " + f.url);
  if (current.state === "partial") reasons.push("Required audit incomplete");
  current.gate = { passed: reasons.length === 0, reasons };
  return current;
}
