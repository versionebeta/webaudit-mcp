# Architecture decisions

## Runtime and protocol

Node 24, strict TypeScript and pnpm 11.25.0 form the development baseline. The official MCP SDK 1.32.2 serves the established stdio transport. The SDK handles framing and negotiation. A single core owns rules and gates.

## Browser and network

Playwright 1.66.0 launches sandboxed Chromium. A local proxy pins validated DNS addresses and permits only the target origin. HTTPS uses CONNECT to the pinned address. Browser routes block other origins, non-read methods and WebSockets. Service workers are blocked. Explicit local allowlists only permit loopback addresses. The proxy prevents redirects to other origins from reaching their destination. DNS validation alone would not provide that protection.

Robots checks use the same address policy. Redirects inside HTTPS tunnels cannot be inspected by the proxy. The browser checks the final origin, and robots restrictions are checked on initial and discovered URLs. Use isolated operating-system egress controls for untrusted workloads. The local browser is not a security boundary for hostile content.

## Storage and jobs

Runs use atomic JSON writes under a trusted local directory. Run IDs are UUIDs. The MCP server permits one background start_audit job at a time and retains bounded in-memory status. Completed runs remain on disk until the operator removes them. Restarted processes recover completed results from disk; interrupted jobs cannot be resumed. Synchronous inspect and journey calls should be serialized by the client.

## Scoring and gates

Rule results are aggregated per rule and page with equal weights. Not-applicable checks are excluded. Unevaluated checks reduce coverage. Scores are descriptive and depend on the selected modules. The default gate fails on confirmed high or critical findings and coverage below 0.9. Explicit required modules must have an evaluated check. Heuristics remain informational. Baselines compare only identical normalized configurations. Lighthouse 13.8.0 runs twice for the first target with simulated throttling. Its native score, LCP, CLS and TBT remain separate from rule scores.

## Packaging and remote use

The Action builds the pinned checkout and invokes the CLI with argument arrays. Package names and MIT licensing remain proposals pending owner review. No registry publication is configured. Remote HTTP and OVH deployment are deferred until authentication, isolation, quotas and security review are complete.

## Dependency security

Lighthouse 13.8.0 and Zod 4.6.7 replaced earlier development versions after a production dependency audit identified high-severity advisories. The production audit passed after upgrading and removing the older YAML dependency. Review advisories before each release.
