# ChatGPT Work

## Start with the ZIP

1. Download `WebAudit_MCP_Work_Kit.zip` from the owner, or generate it from a Git checkout as described below.
2. Open a new Work task and attach the ZIP. Keep the repository private.
3. Copy the prompt below into the message and send it with the attachment. Work can run commands in its available environment when permissions and tools permit.
4. Review the returned reports and the list of checks that could not run.

## Prompt to copy

```text
Usa ChatGPT Work per eseguire WebAudit MCP dal pacchetto allegato.

1. Estrai lo ZIP e leggi WORK_START.txt, webaudit-mcp/README.md, webaudit-mcp/AGENTS.md e webaudit-mcp/docs/WORK.md. Esegui i comandi dalla cartella webaudit-mcp.
2. Verifica gli strumenti disponibili. Usa Node.js 24 e pnpm 11.25.0. Installa le dipendenze con pnpm install --frozen-lockfile e il Chromium Playwright con pnpm --filter @webaudit-mcp/core exec playwright install --with-deps chromium, solo se l'ambiente lo consente. Evita modifiche globali quando possibile.
3. Esegui pnpm build, pnpm typecheck, pnpm lint e pnpm test. Avvia il fixture locale con node fixtures/server.mjs in background e termina il processo al termine.
4. Esegui node packages/cli/dist/index.js scan http://127.0.0.1:4173/good --local --out webaudit-results e ripeti sul percorso /missing con --profile ci in una directory distinta. Il secondo può terminare con codice 1 per il quality gate.
5. Se possibile verifica anche l'inizializzazione MCP stdio e la lista degli strumenti. Leggi i report, riassumi risultati, copertura e limitazioni. Restituisci i report HTML e JSON disponibili.
6. Se Chromium o la rete sono bloccati, completa i controlli indipendenti e indica esattamente cosa non è stato eseguito. Non dichiarare riusciti i test saltati.

Non effettuare deployment, non pubblicare dati e non scansionare siti esterni senza autorizzazione. Per un sito reale chiedimi l'URL autorizzato.
```

The same prompt is stored in [WORK_START.txt](WORK_START.txt). The kit generator puts a copy at the ZIP root.

## Generate the kit

From a Git checkout with Python 3 and Git installed, after committing the desired changes

```sh
python3 scripts/package-work.py
```

The output is `WebAudit_MCP_Work_Kit.zip` in the current directory. The script packages the committed `HEAD` revision and refuses to overwrite an existing file. To select a revision and a new filename

```sh
python3 scripts/package-work.py --ref main --output WebAudit_Work_main.zip
```

The archive contains `WORK_START.txt` and the tracked source under `webaudit-mcp/`. Uncommitted changes, installed dependencies and local reports are excluded. Review tracked files for secrets before sharing. Only share the private ZIP with authorized recipients.

GitHub's Download ZIP also provides source, but the prompt will be under `docs/WORK_START.txt`. Attach the archive and paste that prompt into Work.

## Environment and limitations

Work can install dependencies and run the CLI if its environment permits network access, package installation and browser execution. Use Node.js 24 and pnpm 11.25.0. Chromium and OS dependencies may be unavailable in a restricted environment. Ask Work to report skipped checks and return available results.

A cloud loopback address refers to the cloud environment. To audit a preview on your own computer, use desktop Work with access to the project and run the preview in that environment, or arrange a separately authorized reachable endpoint.

Local execution can still send tool results and task context to the cloud. Review reports before sharing and avoid credentials and private data.

## Native MCP tools

The kit runs the CLI and can test the local stdio server. A ZIP does not register native ChatGPT MCP tools. See [ChatGPT integration](CHATGPT.md) for supported connection options. No remote endpoint or deployment is configured.

## Work browser fallback

When Playwright Chromium cannot launch, use the Work browser for a separate visual inspection if the target is reachable from that browser and the owner has authorized access. Check page navigation, visible content, layout and obvious broken interactions. Record the URL, observations and any available screenshots.

The Work cloud browser runs on a separate computer. It may not reach the task's loopback fixture. The documented browser interface does not provide a Playwright executable or a CDP endpoint to the project. Do not assume it can replace the Chromium process used by the engine.

Do not mark Playwright, axe, Lighthouse, crawler, visual baseline or MCP browser integration tests as passed based on visual inspection. Run those checks in a supported environment with matching Chromium and a working sandbox. Do not expose a local server publicly just to make the browser reach it.

See [OpenAI cloud browser guidance](https://help.openai.com/en/articles/20001280-using-cloud-browser-in-chatgpt).
