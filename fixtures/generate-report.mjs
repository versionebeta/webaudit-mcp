import { mkdir, writeFile } from "node:fs/promises";
import { createFixture } from "./server.mjs";
import {
  audit,
  renderHtml,
  renderMarkdown,
  renderJunit,
} from "../packages/core/dist/index.js";
const server = createFixture();
await new Promise((resolve) => server.listen(4173, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:4173";
try {
  const run = await audit(
    { url: origin + "/missing-label", profile: "ci" },
    { localOrigins: [origin] },
  );
  await mkdir("docs/sample-report", { recursive: true });
  await Promise.all([
    writeFile("docs/sample-report/report.json", JSON.stringify(run, null, 2)),
    writeFile("docs/sample-report/report.html", renderHtml(run)),
    writeFile("docs/sample-report/summary.md", renderMarkdown(run)),
    writeFile("docs/sample-report/junit.xml", renderJunit(run)),
  ]);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
