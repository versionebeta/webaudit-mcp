import { chromium, type Browser } from 'playwright';
import axe from 'axe-core';
import { createScopedProxy } from './proxy.js';
import { parseTarget, safeUrl, type NetworkOptions } from './policy.js';

export type Snapshot = {
  url: string; status: number; title: string; description: string; canonical: string[];
  robots: string; lang: string; headings: string[]; links: string[]; imagesWithoutAlt: number;
  viewport: boolean; overflow: boolean; manifest: string | null; text: string;
  actionsWithoutName: number; questions: number; headers: Record<string, string>;
  consoleErrors: number; failedRequests: number; axe: { id: string; impact: string | null; nodes: string[] }[];
};

export async function collectPages(
  target: string, maxPages: number, device: 'desktop' | 'mobile', options: NetworkOptions,
  signal?: AbortSignal,
): Promise<{ pages: Snapshot[]; attempted: number; errors: string[] }> {
  const start = parseTarget(target);
  const proxy = await createScopedProxy(target, options);
  let browser: Browser | undefined;
  const errors: string[] = [];
  const pages: Snapshot[] = [];
  let attempted = 0;
  try {
    browser = await chromium.launch({
      proxy: { server: proxy.url, bypass: '<-loopback>' },
      chromiumSandbox: true,
      ...(process.env.WEBAUDIT_CHROMIUM_PATH ? { executablePath: process.env.WEBAUDIT_CHROMIUM_PATH } : {}),
      args: ['--disable-http2', '--disable-quic', '--disable-background-networking'],
    });
    const context = await browser.newContext({
      viewport: device === 'mobile' ? { width: 390, height: 844 } : { width: 1365, height: 768 },
      serviceWorkers: 'block', acceptDownloads: false,
    });
    await context.route('**/*', async route => {
      const request = route.request();
      try {
        const url = parseTarget(request.url());
        if (url.origin !== start.origin || !['GET', 'HEAD'].includes(request.method())) {
          await route.abort(); return;
        }
        await route.continue();
      } catch { await route.abort().catch(() => undefined); }
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    const queue = [start.href];
    const seen = new Set<string>();
    const deadline = Date.now() + 180000;
    while (queue.length && attempted < maxPages && Date.now() < deadline && !signal?.aborted) {
      const current = queue.shift()!;
      if (seen.has(current)) continue;
      seen.add(current); attempted++;
      const page = await context.newPage();
      let consoleErrors = 0;
      let failedRequests = 0;
      page.on('console', msg => { if (msg.type() === 'error') consoleErrors++; });
      page.on('pageerror', () => { consoleErrors++; });
      page.on('requestfailed', () => { failedRequests++; });
      const abort = () => { void page.close().catch(() => undefined); };
      signal?.addEventListener('abort', abort, { once: true });
      try {
        const response = await page.goto(current, { waitUntil: 'domcontentloaded', timeout: 20000 });
        if (!response || parseTarget(page.url()).origin !== start.origin) throw new Error('Navigation outside scope');
        const headers = await response.allHeaders();
        const data = await page.evaluate(() => {
          const attr = (selector: string, name: string) => document.querySelector(selector)?.getAttribute(name) ?? '';
          const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href]')).slice(0, 1000).map(a => a.href);
          return {
            title: document.title.slice(0, 300),
            description: attr('meta[name="description" i]', 'content').slice(0, 500),
            canonical: Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="canonical" i]')).slice(0, 10).map(a => a.href),
            robots: attr('meta[name="robots" i]', 'content').slice(0, 300),
            lang: document.documentElement.lang.slice(0, 30),
            headings: Array.from(document.querySelectorAll('h1,h2,h3')).slice(0, 100).map(e => e.tagName + ': ' + (e.textContent ?? '').trim().slice(0, 120)),
            links, imagesWithoutAlt: document.querySelectorAll('img:not([alt])').length,
            viewport: !!attr('meta[name="viewport" i]', 'content'),
            overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
            manifest: attr('link[rel="manifest"]', 'href') || null,
            text: (document.body?.innerText ?? '').slice(0, 12000),
            actionsWithoutName: Array.from(document.querySelectorAll('button,a[href],input:not([type="hidden"])')).slice(0, 500)
              .filter(e => !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent?.trim() || (e as HTMLInputElement).labels?.length || e.getAttribute('title'))).length,
            questions: Array.from(document.querySelectorAll('h1,h2,h3,h4')).filter(e => e.textContent?.includes('?')).length,
          };
        });
        await page.evaluate(axe.source);
        const violations = await page.evaluate(async () => {
          const engine = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string | null; nodes: { target: string[] }[] }[] }> } }).axe;
          const result = await engine.run();
          return result.violations.slice(0, 100).map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 20).map(n => n.target.join(' ')) }));
        });
        const links = data.links.flatMap(link => {
          try {
            const url = parseTarget(link);
            // Query variants can create unbounded crawl spaces.
            if (url.origin !== start.origin || url.search) return [];
            return [url.href];
          } catch { return []; }
        });
        for (const link of links) if (queue.length < 1000 && !seen.has(link) && !queue.includes(link)) queue.push(link);
        const selectedHeaders = Object.fromEntries(['content-security-policy','x-content-type-options','strict-transport-security','x-frame-options','content-type']
          .filter(k => headers[k]).map(k => [k, headers[k]!.slice(0, 1000)]));
        pages.push({ ...data, url: safeUrl(page.url()), status: response.status(), links: links.map(safeUrl), canonical: data.canonical.map(v => { try { return safeUrl(v); } catch { return 'invalid'; } }),
          headers: selectedHeaders, consoleErrors, failedRequests, axe: violations });
      } catch {
        errors.push('Page collection failed for ' + safeUrl(current));
      } finally {
        signal?.removeEventListener('abort', abort);
        await page.close().catch(() => undefined);
      }
    }
    await context.close();
  } finally {
    await browser?.close().catch(() => undefined);
    await proxy.close();
  }
  return { pages, attempted, errors };
}
