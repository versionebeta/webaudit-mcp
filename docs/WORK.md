# Using WebAudit with ChatGPT Work

Work can execute commands in its available environment when the task and permissions permit. It can use the WebAudit CLI from a checked-out copy. This does not register WebAudit as a native ChatGPT MCP tool.

## Cloud task

1. Provide the project checkout through an authorized connection or upload a source archive. A private GitHub connector does not automatically grant shell git credentials.
2. In the task environment, check Node and pnpm versions. Install the project dependencies and matching Chromium if permitted. Browser downloads, network access and system packages may be restricted.
3. Build and run the local fixture or an authorized reachable preview.

```sh
node --version
pnpm --version
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm --filter @webaudit-mcp/core exec playwright install --with-deps chromium
pnpm build
node packages/cli/dist/index.js doctor
```

Use a separate terminal for `node fixtures/server.mjs`, then run

```sh
node packages/cli/dist/index.js scan http://127.0.0.1:4173/good --local --out webaudit-results
```

A cloud loopback address refers to the cloud environment. To audit a preview on your computer, use desktop Work with access to the project and run the preview in that environment, or arrange a separately authorized reachable endpoint. If browser installation or execution is blocked, report the limitation and use a supported local environment.

## Suggested task

“Build WebAudit in the available environment. Run the fixture audit, inspect the JSON and HTML reports, summarize confirmed issues and coverage. If auditing my project, edit only confirmed issues within the provided checkout, run tests and repeat the audit.”

Review reports before sharing. Local execution can still send tool results and task context to the cloud. Never include secrets in reports or prompts.

## Native MCP tools

For a native ChatGPT tool connection, see [ChatGPT integration](CHATGPT.md). The existing stdio server is designed for local coding clients. A supported secure tunnel and compatible server transport, or an authorized HTTPS service, are needed for a ChatGPT custom connection. Availability depends on account and workspace policy. No remote endpoint is configured.

## References

- [ChatGPT Work and Codex](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex)
- [Agent security and local work sync](https://help.openai.com/en/articles/20001548-agent-security-and-local-work-sync-in-chatgpt)
