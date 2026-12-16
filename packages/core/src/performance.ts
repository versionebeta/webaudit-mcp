import { chromium } from "playwright";
import { launch } from "chrome-launcher";
import { createScopedProxy } from "./proxy.js";
import type { NetworkOptions } from "./policy.js";

export type LabSample = {
  lighthouseVersion: string;
  score: number | null;
  lcpMs: number | null;
  cls: number | null;
  tbtMs: number | null;
};
export async function measurePerformance(
  url: string,
  device: "desktop" | "mobile",
  options: NetworkOptions,
  signal?: AbortSignal,
): Promise<LabSample[]> {
  const proxy = await createScopedProxy(url, options);
  const samples: LabSample[] = [];
  try {
    const { default: lighthouse } = await import("lighthouse");
    for (let i = 0; i < 2; i++) {
      if (signal?.aborted) throw new Error("Cancelled");
      const chrome = await launch({
        chromePath:
          process.env.WEBAUDIT_CHROMIUM_PATH ?? chromium.executablePath(),
        chromeFlags: [
          "--headless",
          "--disable-gpu",
          "--disable-http2",
          "--disable-quic",
          "--disable-background-networking",
          "--proxy-server=" + proxy.url,
          "--proxy-bypass-list=<-loopback>",
        ],
        ignoreDefaultFlags: true,
        logLevel: "silent",
        handleSIGINT: false,
      });
      const stop = () => chrome.kill();
      signal?.addEventListener("abort", stop, { once: true });
      const timer = setTimeout(stop, 90000);
      try {
        const result = await lighthouse(url, {
          port: chrome.port,
          onlyCategories: ["performance"],
          formFactor: device,
          ...(device === "desktop"
            ? {
                screenEmulation: {
                  mobile: false,
                  width: 1365,
                  height: 768,
                  deviceScaleFactor: 1,
                  disabled: false,
                },
              }
            : {}),
          throttlingMethod: "simulate",
          maxWaitForLoad: 45000,
          logLevel: "silent",
        });
        if (!result || result.lhr.runtimeError)
          throw new Error("Lighthouse failed");
        const lhr = result.lhr;
        const metric = (key: string) => lhr.audits[key]?.numericValue ?? null;
        samples.push({
          lighthouseVersion: lhr.lighthouseVersion,
          score: lhr.categories.performance?.score ?? null,
          lcpMs: metric("largest-contentful-paint"),
          cls: metric("cumulative-layout-shift"),
          tbtMs: metric("total-blocking-time"),
        });
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", stop);
        chrome.kill();
      }
    }
  } finally {
    await proxy.close();
  }
  return samples;
}
