import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AuditInput, modules, type AuditModule, type AuditOptions, type Run } from './schema.js';
import { collectPages } from './browser.js';
import { evaluateRules, hash } from './rules.js';
import { AuditError, parseTarget, safeUrl, type NetworkOptions } from './policy.js';

export * from './schema.js';
export * from './policy.js';
export { rules } from './rules.js';
export { renderHtml, renderMarkdown, compareRuns } from './reports.js';

export type OperatorOptions = NetworkOptions & { storeDir?: string; runId?: string };
const defaults: Record<string, AuditModule[]> = {
  quick: ['seo', 'accessibility', 'security', 'functional'],
  ci: ['seo', 'accessibility', 'security', 'functional', 'responsive'],
  full: [...modules],
  agentic: ['agentic', 'accessibility', 'functional', 'seo'],
};

export async function audit(input: AuditOptions, operator: OperatorOptions = {}, signal?: AbortSignal): Promise<Run> {
  const config = AuditInput.parse(input);
  const target = parseTarget(config.url);
  const selected = [...new Set(config.modules ?? defaults[config.profile]!)];
  const startedAt = new Date().toISOString();
  const collected = await collectPages(target.href, config.maxPages, config.device, operator, signal);
  const result = evaluateRules(collected.pages, selected);
  const scores: Run['scores'] = {};
  for (const module of selected) {
    const evaluated = result.checks.filter(c => c.module === module && ['pass', 'fail'].includes(c.status));
    if (evaluated.length) scores[module] = Math.round(100 * evaluated.filter(c => c.status === 'pass').length / evaluated.length);
  }
  const succeeded = collected.pages.length;
  const coverage = collected.attempted ? succeeded / collected.attempted : 0;
  const partial = collected.errors.length > 0 || !!signal?.aborted || succeeded === 0;
  const reasons = result.findings.filter(f => f.confidence === 'confirmed' && ['high','critical'].includes(f.severity))
    .map(f => f.ruleId + ' ' + f.url);
  if (partial) reasons.push('Required audit incomplete');
  const run: Run = {
    schemaVersion: 1, id: operator.runId ?? randomUUID(), startedAt, finishedAt: new Date().toISOString(),
    state: partial ? 'partial' : 'completed', target: safeUrl(target.href), profile: config.profile, device: config.device,
    configHash: hash(JSON.stringify({ ...config, url: safeUrl(target.href), modules: selected })),
    pages: { attempted: collected.attempted, succeeded, failed: collected.attempted - succeeded },
    ...result, scores, coverage, warnings: [...collected.errors, 'Automated checks do not certify accessibility, legal compliance or search rankings.'],
    gate: { passed: reasons.length === 0, reasons },
  };
  if (operator.storeDir) await saveRun(run, operator.storeDir);
  return run;
}

function runPath(dir: string, id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id))
    throw new AuditError('INVALID_INPUT', 'Invalid run ID');
  return path.join(path.resolve(dir), id + '.json');
}
export async function saveRun(run: Run, dir: string) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const file = runPath(dir, run.id);
  const temp = file + '.' + randomUUID() + '.tmp';
  await writeFile(temp, JSON.stringify(run, null, 2), { mode: 0o600, flag: 'wx' });
  await rename(temp, file);
}
export async function loadRun(dir: string, id: string): Promise<Run> {
  const file = runPath(dir, id);
  try { return JSON.parse(await readFile(file, 'utf8')) as Run; }
  catch { throw new AuditError('NOT_FOUND', 'Run not found'); }
}
export function localOperator(): OperatorOptions {
  const origins = (process.env.WEBAUDIT_LOCAL_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);
  return { localOrigins: origins, storeDir: process.env.WEBAUDIT_STORE ?? path.resolve('.webaudit/runs') };
}
