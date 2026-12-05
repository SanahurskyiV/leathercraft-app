import { describe, expect, it } from "vitest";
import { checkFreshness, checkFreshnessPages, freshnessUrls, readCommit } from "./check-freshness";

// AC-10: after a deploy, poll the live product page until it carries the pushed commit id.
// Match within 10 min → live; 10–15 min → recorded over target, CI not failed; none in 15 min →
// fail with the measured delay.

const MIN = 60_000;
const page = (commit: string) => `<html><head><meta name="commit" content="${commit}"/></head></html>`;

/** A fake clock + fetch: the page shows `old` until `liveAfterMs`, then `sha`. */
function harness(liveAfterMs: number | null, sha = "abc1234", liveSha = sha) {
  let now = 0;
  const requests: { url: string; headers: Record<string, string> }[] = [];
  const fetchImpl = async (url: string, init?: { headers?: Record<string, string> }) => {
    requests.push({ url, headers: init?.headers ?? {} });
    const live = liveAfterMs !== null && now >= liveAfterMs;
    return { ok: true, status: 200, text: async () => page(live ? liveSha : "old0000") };
  };
  return {
    requests,
    run: () =>
      checkFreshness({
        url: "https://example.test/uk/products/demo-bifold-wallet/",
        expected: sha,
        startedAt: 0,
        now: () => now,
        sleep: async (ms) => {
          now += ms;
        },
        fetchImpl,
        intervalMs: 30_000,
        includes: async (live, expected) => live === "newer99" && expected === sha,
      }),
  };
}

describe("freshness check", () => {
  it("reads the commit meta tag", () => {
    expect(readCommit(page("deadbeef"))).toBe("deadbeef");
    expect(readCommit("<html></html>")).toBeUndefined();
  });

  it("records the latency when the live page matches within the target", async () => {
    const h = harness(4 * MIN);
    const result = await h.run();
    expect(result.status).toBe("live");
    expect(result.latencyMs).toBe(4 * MIN);
    expect(result.exitCode).toBe(0);
  });

  it("bypasses caches on every request", async () => {
    const h = harness(MIN);
    await h.run();
    const urls = h.requests.map((r) => r.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const r of h.requests) expect(r.headers["Cache-Control"]).toBe("no-cache");
  });

  it("records a match after 12 minutes as over target without failing", async () => {
    const result = await harness(12 * MIN).run();
    expect(result.status).toBe("over-target");
    expect(result.latencyMs).toBe(12 * MIN);
    expect(result.exitCode).toBe(0);
  });

  it("passes when a newer commit that includes this one is already live (review F6)", async () => {
    const result = await harness(3 * MIN, "abc1234", "newer99").run();
    expect(result.status).toBe("live");
    expect(result.latencyMs).toBe(3 * MIN);
    expect(result.exitCode).toBe(0);
    expect(result.summary).toContain("newer99");
  });

  it("does not pass on an unrelated live commit", async () => {
    const result = await harness(3 * MIN, "abc1234", "other00").run();
    expect(result.status).toBe("timeout");
  });

  it("fails with the measured delay when nothing matches in 15 minutes", async () => {
    const result = await harness(null).run();
    expect(result.status).toBe("timeout");
    expect(result.latencyMs).toBeGreaterThanOrEqual(15 * MIN);
    expect(result.exitCode).toBe(1);
    expect(result.summary).toMatch(/15/);
  });
});

describe("freshness pages (catalog-browsing QG-5)", () => {
  it("polls the live catalog page as well as the product page", () => {
    const urls = freshnessUrls();
    expect(urls).toHaveLength(2);
    expect(urls[0]).toMatch(/\/uk\/products\/demo-bifold-wallet\/$/);
    expect(urls[1]).toMatch(/\/uk\/catalog\/$/);
  });

  it("passes only when every page carries the commit, reporting each", async () => {
    let now = 0;
    const live = new Set(["https://example.test/uk/products/x/"]);
    const result = await checkFreshnessPages({
      urls: ["https://example.test/uk/products/x/", "https://example.test/uk/catalog/"],
      expected: "abc1234",
      startedAt: 0,
      now: () => now,
      sleep: async (ms) => {
        now += ms;
      },
      intervalMs: 60_000,
      includes: async () => false,
      fetchImpl: async (url) => ({
        ok: true,
        status: 200,
        text: async () => page([...live].some((u) => url.startsWith(u)) ? "abc1234" : "old0000"),
      }),
    });
    expect(result.exitCode).toBe(1);
    expect(result.summary).toContain("/uk/catalog/");
    expect(result.summary).toContain("/uk/products/x/");
  });

  it("passes when both pages carry the commit", async () => {
    let now = 0;
    const result = await checkFreshnessPages({
      urls: ["https://example.test/uk/products/x/", "https://example.test/uk/catalog/"],
      expected: "abc1234",
      startedAt: 0,
      now: () => now,
      sleep: async (ms) => {
        now += ms;
      },
      includes: async () => false,
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => page("abc1234") }),
    });
    expect(result.exitCode).toBe(0);
  });
});
