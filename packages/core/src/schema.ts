import { z } from 'zod';

export const modules = ['seo', 'accessibility', 'security', 'functional', 'responsive', 'geo', 'aeo', 'agentic', 'pwa'] as const;
export const ModuleSchema = z.enum(modules);
export type AuditModule = z.infer<typeof ModuleSchema>;
export const AuditInput = z.object({
  url: z.string().min(1).max(2048),
  profile: z.enum(['quick', 'ci', 'full', 'agentic']).default('quick'),
  modules: z.array(ModuleSchema).min(1).max(modules.length).optional(),
  maxPages: z.number().int().min(1).max(100).default(1),
  device: z.enum(['desktop', 'mobile']).default('desktop'),
}).strict();
export type AuditOptions = z.input<typeof AuditInput>;
export type Status = 'pass' | 'fail' | 'not_applicable' | 'not_run' | 'error';
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical';
export type Finding = {
  id: string; fingerprint: string; ruleId: string; ruleVersion: string;
  module: AuditModule; severity: Severity; confidence: 'confirmed' | 'likely' | 'heuristic';
  url: string; selector: string; title: string; expected: string; observed: string;
  remediation: string; evidenceIds: string[];
};
export type Check = { ruleId: string; url: string; module: AuditModule; status: Status };
export type Run = {
  schemaVersion: 1; id: string; startedAt: string; finishedAt: string;
  state: 'completed' | 'partial'; target: string; profile: string; device: string;
  configHash: string; pages: { attempted: number; succeeded: number; failed: number };
  checks: Check[]; findings: Finding[]; evidence: { id: string; text: string }[];
  scores: Partial<Record<AuditModule, number>>; coverage: number; warnings: string[];
  gate: { passed: boolean; reasons: string[] };
};
