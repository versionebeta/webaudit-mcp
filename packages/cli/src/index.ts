#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { parse as parseYaml } from 'yaml';
import { audit, localOperator, renderHtml, renderMarkdown, compareRuns, type AuditOptions, type Run } from '@webaudit-mcp/core';

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'doctor') {
    const { access } = await import('node:fs/promises');
    const executable = process.env.WEBAUDIT_CHROMIUM_PATH ?? chromium.executablePath();
    await access(executable);
    console.log(JSON.stringify({ node: process.version, chromium: 'available', executable }));
    return;
  }
  if (command === 'compare') {
    if (!args[0] || !args[1]) throw new Error('Usage: webaudit compare baseline.json current.json');
    const read = async (p: string) => JSON.parse(await readFile(p, 'utf8')) as Run;
    console.log(JSON.stringify(compareRuns(await read(args[0]), await read(args[1])), null, 2)); return;
  }
  if (command !== 'scan' || !args[0]) throw new Error('Usage: webaudit scan URL [--profile quick|ci|full|agentic] [--max-pages N] [--out DIR] [--local] [--config FILE]');
  const url = args[0];
  const flags = new Map<string, string>();
  let local = false;
  for (let i = 1; i < args.length; i++) {
    const key = args[i]!;
    if (key === '--local') { local = true; continue; }
    if (!['--profile','--max-pages','--out','--config','--device'].includes(key) || !args[i+1]) throw new Error('Invalid option ' + key);
    flags.set(key, args[++i]!);
  }
  const config = flags.has('--config') ? parseYaml(await readFile(flags.get('--config')!, 'utf8')) as Record<string, unknown> : {};
  // Configuration is intentionally restricted to audit options. Network trust
  // is controlled separately by the operator.
  const input = { ...config, url, ...(flags.has('--profile') ? { profile: flags.get('--profile') } : {}),
    ...(flags.has('--max-pages') ? { maxPages: Number(flags.get('--max-pages')) } : {}),
    ...(flags.has('--device') ? { device: flags.get('--device') } : {}) } as AuditOptions;
  const operator = localOperator();
  if (local) operator.localOrigins = [...(operator.localOrigins ?? []), new URL(url).origin];
  const run = await audit(input, operator);
  const out = path.resolve(flags.get('--out') ?? 'webaudit-results');
  await mkdir(out, { recursive: true, mode: 0o700 });
  await Promise.all([
    writeFile(path.join(out, 'report.json'), JSON.stringify(run, null, 2)),
    writeFile(path.join(out, 'report.html'), renderHtml(run)),
    writeFile(path.join(out, 'summary.md'), renderMarkdown(run)),
  ]);
  console.log(JSON.stringify({ runId: run.id, state: run.state, gate: run.gate, output: out }));
  process.exitCode = run.state === 'partial' ? 3 : run.gate.passed ? 0 : 1;
}
main().catch(e => { console.error(e instanceof Error ? e.message : 'Execution failed'); process.exitCode = 2; });
