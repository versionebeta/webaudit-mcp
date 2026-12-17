# Optional cloud service evaluation

The repository provides local CLI and stdio MCP. A hosted service is a separate proposal and is not implemented.

## Service options

| Option                 | Benefits                                             | Tradeoffs                                              |
| ---------------------- | ---------------------------------------------------- | ------------------------------------------------------ |
| Local only             | No hosting cost or hosted user data                  | Users install Chromium                                 |
| Hosted API and MCP     | Shared setup, usage metering and optional paid plans | Browser compute, isolation, authentication and support |
| Dedicated team hosting | Predictable capacity and private workspaces          | Higher operational commitment                          |

A possible trial grants three audits per verified account. Define whether this is lifetime or a rolling allowance before launch. A lifetime trial is easier to budget. Enforce quotas atomically on the server when a job is accepted, with idempotency, concurrency limits and clear handling of failed jobs. Keys authenticate an account and must be revocable, hashed at rest and shown only once. Never put keys in URLs or browser analytics. Rate-limit signups and detect abuse without promising perfect identity checks.

## Security and operations

Use a compatible authenticated MCP Streamable HTTP gateway and isolated browser workers. Enforce public-only egress at the network layer, including redirects and subresources. Block metadata and private networks. Bound pages, time, memory, disk and concurrency. Isolate runs by account, redact reports, set retention, and keep logs and credentials out of worker environments. Verify client authorization compatibility and run adversarial tests before exposing any endpoint.

## Revenue options

A human-facing portal could offer optional rewarded ads for additional non-transferable service credits, subject to provider approval and policy. Google Ad Manager supports rewarded web inventory in eligible contexts. AdSense vignette ads appear between page loads and do not by themselves prove a reward was earned. A headless MCP call cannot watch a video. Do not require ad clicks or simulate impressions. Provide an alternative when ads are unavailable or declined.

Compare sponsorships, paid credits and subscriptions with ads. Measure net revenue per completed audit against browser CPU, bandwidth, storage, abuse and support costs. Advertiser demand, country, fill rate and consent affect revenue. No format is guaranteed to pay more. For EEA audiences review consent requirements and Google publisher policies with qualified advice.

References

- [Rewarded web ads](https://support.google.com/admanager/answer/9116812)
- [Reward policies](https://support.google.com/admanager/answer/7496282)
- [Vignette ads](https://support.google.com/adsense/answer/16531962)
- [Google consent requirements](https://support.google.com/adsense/answer/13554116)
