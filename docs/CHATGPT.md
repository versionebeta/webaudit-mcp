# ChatGPT integration

WebAudit currently exposes a local MCP stdio server and a CLI. ChatGPT cannot connect directly to a process on your computer through a stdio command. A ChatGPT integration needs a compatible Streamable HTTP MCP endpoint or supported secure tunnel. The local server remains the default.

For running the CLI inside a Work task, see [ChatGPT Work](WORK.md).

## Available paths

- **Codex or Claude Code** can run the local stdio server. See [Codex](CODEX.md) and [Claude Code](CLAUDE.md).
- **ChatGPT custom app** can connect to a supported remote MCP endpoint or Secure MCP Tunnel where available. Availability depends on account, workspace permissions and product surface. Consult [OpenAI's connection guide](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).
- **Manual use** remains available by running the CLI locally and sharing only a reviewed, redacted report with ChatGPT.

## Proposed integration

A future adapter should reuse the core and MCP tool definitions over Streamable HTTP. Keep the existing stdio transport intact. A local HTTP listener alone does not make the server accessible to ChatGPT. A supported tunnel or separately authorized hosting is required for an actual connection.

Before enabling a connection

1. Restrict access to authenticated, authorized users. Implement the authentication required by the selected client and validate tokens and scopes server-side.
2. Enforce network policy on every redirect and browser request. Deny private addresses by default. Local origin allowlists must be controlled by the operator.
3. Isolate runs and evidence per user, apply retention and size limits, and redact sensitive content. Never expose arbitrary filesystem paths.
4. Rate-limit audit creation, bound concurrency and execution time, validate input, and restrict allowed browser origins.
5. Test MCP initialization, tool discovery, audit, polling, evidence and verification with a local fixture. Verify the actual ChatGPT connection separately and record the result.

The current repository does not ship a ChatGPT HTTP adapter or a configured tunnel. No deployment, public endpoint or account connection is enabled by this guide.

## References

- [Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [OpenAI plugin connection and testing](https://developers.openai.com/plugins/deploy/connect-chatgpt)
- [OpenAI MCP server guidance](https://developers.openai.com/api/docs/guides/tools-connectors-mcp)
