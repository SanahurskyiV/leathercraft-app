import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { catalogUrl, productUrl } from "../src/lib/site";

// Freshness check (AC-10, sad §6 flow 6): after a push to main, poll the live product page with
// caches bypassed until it carries the pushed commit id (the <meta name="commit"> tag, T9).
// It runs as its own CI job, so polling starts right after the push (review F5); a newer commit
// that already contains this one also counts as live (review F6). The latency is measured from
// the commit time. The live catalog page is polled the same way (catalog-browsing QG-5), so every
// listing is checked to carry the change too. ≤ 10 min → live; 10–15 min → recorded over
// target but not failed; no match within 15 min → the CI check fails with the measured delay.

const MIN = 60_000;

type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

export type FreshnessOptions = {
  url: string;
  expected: string;
  /** Commit time (ms since epoch) — the latency is measured from here. */
  startedAt: number;
  intervalMs?: number;
  targetMs?: number;
  timeoutMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: FetchLike;
  /** Does the live commit already contain the expected one (a newer save deployed first)? */
  includes?: (live: string, expected: string) => Promise<boolean>;
};

/** Git ancestry on the deployed branch: fetch, then `merge-base --is-ancestor expected live`. */
async function gitIncludes(live: string, expected: string): Promise<boolean> {
  try {
    execFileSync("git", ["fetch", "--quiet", "origin"], { stdio: "ignore" });
    execFileSync("git", ["merge-base", "--is-ancestor", expected, live], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export type FreshnessResult = {
  status: "live" | "over-target" | "timeout";
  latencyMs: number;
  exitCode: 0 | 1;
  summary: string;
};

export function readCommit(html: string): string | undefined {
  return /<meta[^>]+name="commit"[^>]+content="([^"]*)"/.exec(html)?.[1];
}

const minutes = (ms: number) => (ms / MIN).toFixed(1);

export async function checkFreshness({
  url,
  expected,
  startedAt,
  intervalMs = 20_000,
  targetMs = 10 * MIN,
  timeoutMs = 15 * MIN,
  now = Date.now,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  fetchImpl = fetch as unknown as FetchLike,
  includes = gitIncludes,
}: FreshnessOptions): Promise<FreshnessResult> {
  const deadline = now() + timeoutMs;
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetchImpl(`${url}${sep}freshness=${expected}-${attempt}`, {
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      const live = res.ok ? readCommit(await res.text()) : undefined;
      const superseded = live !== undefined && live !== expected && (await includes(live, expected));
      if (live === expected || superseded) {
        const latencyMs = now() - startedAt;
        const over = latencyMs > targetMs;
        const via = superseded ? ` (у складі новішого коміту ${live})` : "";
        return {
          status: over ? "over-target" : "live",
          latencyMs,
          exitCode: 0,
          summary: over
            ? `Свіжість: коміт ${expected}${via} на сайті через ${minutes(latencyMs)} хв — понад ціль ${minutes(targetMs)} хв.`
            : `Свіжість: коміт ${expected}${via} на сайті через ${minutes(latencyMs)} хв.`,
        };
      }
    } catch {
      // A network hiccup is just another miss; keep polling until the deadline.
    }
    if (now() >= deadline) {
      const latencyMs = now() - startedAt;
      return {
        status: "timeout",
        latencyMs,
        exitCode: 1,
        summary: `Свіжість: коміт ${expected} не з'явився на сайті за ${minutes(timeoutMs)} хв (минуло ${minutes(latencyMs)} хв від коміту).`,
      };
    }
    await sleep(intervalMs);
  }
}

/** The live pages the check polls: one product page and the catalog page. */
export function freshnessUrls(slug = process.env.FRESHNESS_SLUG ?? "demo-bifold-wallet"): string[] {
  return [productUrl("uk", slug), catalogUrl("uk")];
}

/** Polls every page at once; fails if any page misses the deadline. One summary line per page. */
export async function checkFreshnessPages({
  urls,
  ...options
}: Omit<FreshnessOptions, "url"> & { urls: string[] }): Promise<Pick<FreshnessResult, "exitCode" | "summary">> {
  const results = await Promise.all(urls.map((url) => checkFreshness({ ...options, url })));
  return {
    exitCode: results.some((r) => r.exitCode !== 0) ? 1 : 0,
    summary: results.map((r, i) => `${urls[i]}: ${r.summary}`).join("\n"),
  };
}

async function main(): Promise<number> {
  const expected = process.env.GITHUB_SHA ?? execFileSync("git", ["rev-parse", "HEAD"]).toString().trim();
  const committedAt = Number(execFileSync("git", ["show", "-s", "--format=%ct", expected]).toString().trim()) * 1000;
  const result = await checkFreshnessPages({ urls: freshnessUrls(), expected, startedAt: committedAt });
  console.log(result.summary);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${result.summary}\n`);
  return result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
