# Consumer GitHub Actions

Run the preview in a separate trusted workflow step. The action accepts URL, profile, max-pages, output-dir, allow-local and install-browser. The action builds the checked-out private action and installs matching Chromium on Linux. Grant the consuming repository access in the private repository Actions settings if needed.

```yaml
name: Website quality
on: [pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  audit:
    runs-on: ubuntu-22.04
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020
        with:
          node-version: "24"
      - run: npm ci && npm run build
      - name: Start preview
        run: |
          npm run preview -- --host 127.0.0.1 > preview.log 2>&1 &
          echo $! > preview.pid
          for i in $(seq 1 30); do
            if curl --fail --silent http://127.0.0.1:4173/ > /dev/null; then exit 0; fi
            sleep 1
          done
          exit 1
      - uses: versionebeta/webaudit-mcp@REPLACE_WITH_REVIEWED_COMMIT_SHA
        with:
          url: http://127.0.0.1:4173
          allow-local: "true"
          profile: ci
          max-pages: "10"
      - uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02
        if: always()
        with:
          name: webaudit-results
          path: webaudit-results/
      - if: always()
        run: if test -f preview.pid; then kill "$(cat preview.pid)" || true; fi
```

The example requires a real reviewed commit SHA. Branch protection must be configured separately to require the audit check. Do not use pull_request_target to run untrusted code. Preview build commands and the action both execute code from the selected repository. Use isolated hosted runners without secrets.

Outputs are status, report-path, json-path and summary-path. On a failing audit the step fails and artifacts should be uploaded with `if: always()`. A failed setup may leave no report.
