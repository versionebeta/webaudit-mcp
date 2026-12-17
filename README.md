# WebAudit MCP

Local-first website quality audits for coding agents and CI. A shared TypeScript engine powers the CLI and the MCP stdio server. Browser audits use Playwright Chromium, axe and optional Lighthouse lab measurements. No LLM key or hosted service is required.

[MIT License](LICENSE)

## Quick start

Requirements are Node.js 24 and pnpm 11.25.0. Chromium requires a supported OS and a working sandbox.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm --filter @webaudit-mcp/core exec playwright install --with-deps chromium
pnpm build
node packages/cli/dist/index.js doctor
node fixtures/server.mjs
```

In another terminal

```sh
node packages/cli/dist/index.js scan http://127.0.0.1:4173/good --local --out webaudit-results
node packages/cli/dist/index.js scan http://127.0.0.1:4173/missing --local --profile ci
```

Public HTTP(S) targets are checked against the public address policy. Loopback targets require explicit authorization through `--local`. The output contains JSON, offline HTML, Markdown and JUnit. Exit codes are 0 for pass, 1 for gate failure, 2 for invalid input or execution failure, and 3 for incomplete collection. A failed gate still writes reports.

## AI coding clients

Choose the guide for [Codex](docs/CODEX.md) or [Claude Code](docs/CLAUDE.md) for installation, configuration, local preview access, prompts and troubleshooting. Both clients use the same local MCP server. See [all client settings](docs/CLIENTS.md).

For ChatGPT options and current limitations, see [ChatGPT integration](docs/CHATGPT.md).

[Download the ChatGPT Work ZIP](https://github.com/versionebeta/webaudit-mcp/raw/refs/heads/main/downloads/WebAudit_MCP_Work_Kit.zip) and follow the [Work setup and prompt](docs/WORK.md).

## MCP

Build first, then configure the absolute path to `packages/mcp-server/dist/index.js` in your client. For Codex

```sh
codex mcp add webaudit -- node /absolute/path/webaudit-mcp/packages/mcp-server/dist/index.js
codex mcp list
```

For an authorized local preview, set `WEBAUDIT_LOCAL_ORIGINS` to a comma-separated list of exact loopback origins in the server environment. The server cannot grant itself access through a tool argument. `WEBAUDIT_STORE` optionally selects the local run directory. Reports default to `.webaudit/runs` in the server working directory. See [client setup](docs/CLIENTS.md).

The agent can start an audit, poll its status, inspect findings and evidence, propose fixes and verify the result after editing the project. Tool output derived from a website is untrusted. No tool edits source files.

## Configuration

```yaml
version: 1
profile: ci
maxPages: 10
maxDepth: 3
device: desktop
qualityGate:
  failOn: high
  minimumCoverage: 0.9
  requiredModules: [seo, accessibility, functional]
```

Pass a file with `--config examples/webaudit.config.yml`. Supply the target URL on the command line. Profiles are quick, ci, full and agentic. Full includes two Lighthouse runs and can take several minutes. Individual modules can be selected in the configuration. Use `--baseline report.json` to compare against an intentionally retained baseline. Incompatible baselines fail as incomplete.

## GitHub Actions

The root [action.yml](action.yml) runs the same CLI on a GitHub-hosted Linux runner. A private action requires appropriate repository access. Use a reviewed full commit SHA when referencing it. See [consumer setup](docs/ACTIONS.md). The example workflow uploads reports even when the gate fails.

## Method and limitations

Crawls are same-origin, bounded by page count, depth and time. Robots directives are checked for the starting URL and discovered links. Browser traffic is constrained by an origin-bound proxy with pinned addresses. Third-party resources are blocked, which can affect findings. Browser contexts are fresh per page. Only GET and HEAD are permitted through the browser route. See [security](SECURITY.md) for limitations.

The engine reports automated observations. Accessibility results require manual review. GEO, AEO, agentic, privacy and responsive signals are heuristics. They do not predict rankings, AI citations or legal compliance. Lighthouse lab metrics are recorded separately from rule scores. Field INP is unavailable. Visual baselines require explicit local approval.

```sh
node packages/cli/dist/index.js visual http://127.0.0.1:4173/good baseline.png --local --approve-baseline
node packages/cli/dist/index.js visual http://127.0.0.1:4173/good baseline.png --local
```

Visual captures may contain sensitive content. Review and retain them locally. Baselines include browser version and viewport metadata.

## Development

```sh
pnpm format:check
pnpm lint
pnpm build
pnpm typecheck
pnpm test
WEBAUDIT_BROWSER_TESTS=1 pnpm test
```

Browser tests require installed Chromium and a functioning sandbox. A trusted local executable can be selected with `WEBAUDIT_CHROMIUM_PATH`. See [STATUS.md](STATUS.md) for actual verification and outstanding work, [architecture decisions](docs/ADR.md) for design choices, and [the backlog](backlog/BACKLOG.csv) for milestones.
