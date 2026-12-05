import fs from "node:fs";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { describe, expect, it } from "vitest";

// The CI check (sad §7): full history for the address guard, the publication gate before the
// build (reasons in the job summary), the brand budget, Lighthouse budgets per URL (spec §6).

type Step = { name?: string; uses?: string; run?: string; with?: Record<string, unknown>; if?: string };
const root = process.cwd();
const ci = loadYaml(fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8")) as {
  jobs: Record<string, { steps: Step[] }>;
};
const steps = Object.values(ci.jobs).flatMap((j) => j.steps);
const indexOf = (pred: (s: Step) => boolean) => steps.findIndex(pred);

describe("CI workflow", () => {
  it("checks out the full history (the address guard needs it)", () => {
    const checkout = steps.find((s) => s.uses?.startsWith("actions/checkout"));
    expect(checkout?.with?.["fetch-depth"]).toBe(0);
  });

  it("runs the publication gate before the build", () => {
    const gate = indexOf((s) => s.run === "npm run validate");
    const build = indexOf((s) => s.run?.includes("npm run build") ?? false);
    expect(gate).toBeGreaterThanOrEqual(0);
    expect(gate).toBeLessThan(build);
  });

  it("runs the brand budget check (fonts + inline logo ≤ 150 KB) after the build", () => {
    const build = indexOf((s) => s.run?.includes("npm run build") ?? false);
    const budget = indexOf((s) => s.run === "npm run check:brand-budget");
    expect(budget).toBeGreaterThan(build);
    expect(steps[budget].name).toBe("Brand budget");
  });

  it("runs Lighthouse after the build", () => {
    const build = indexOf((s) => s.run?.includes("npm run build") ?? false);
    const lh = indexOf((s) => /lhci/.test(s.run ?? ""));
    expect(lh).toBeGreaterThan(build);
  });
});

describe("freshness check (AC-10)", () => {
  // Review F5: its own job, so polling starts right after the push, not after the CI run.
  const job = (ci.jobs as Record<string, { if?: string; needs?: unknown; steps: Step[] }>).freshness;

  it("is a separate job that does not wait for the CI job", () => {
    expect(job).toBeDefined();
    expect(job.needs).toBeUndefined();
    expect(job.steps.some((s) => s.run === "npm run check:freshness")).toBe(true);
    expect(steps.filter((s) => s.run === "npm run check:freshness")).toHaveLength(1);
  });

  it("runs only on pushes to main once the live site exists, with full history", () => {
    expect(job.if).toContain("github.event_name == 'push'");
    expect(job.if).toContain("github.ref == 'refs/heads/main'");
    expect(job.if).toContain("vars.FRESHNESS_CHECK == 'on'");
    expect(job.steps.find((s) => s.uses?.startsWith("actions/checkout"))?.with?.["fetch-depth"]).toBe(0);
  });
});

describe("Lighthouse budgets (spec §6)", () => {
  type Assertions = Record<string, [string, Record<string, number>]>;
  const rc = JSON.parse(fs.readFileSync(path.join(root, "lighthouserc.json"), "utf8")) as {
    ci: {
      collect: { staticDistDir?: string; url: string[]; settings?: Record<string, unknown> };
      assert: { assertions?: Assertions; assertMatrix?: { matchingUrlPattern: string; assertions: Assertions }[] };
    };
  };
  const PRODUCT = "http://localhost/uk/products/demo-bifold-wallet/";
  const NOT_FOUND = "http://localhost/404.html";
  /** The assertions that apply to a URL: every matrix entry whose pattern matches it. */
  const forUrl = (url: string): Assertions =>
    Object.assign(
      {},
      ...(rc.ci.assert.assertMatrix ?? [])
        .filter((m) => new RegExp(m.matchingUrlPattern).test(url))
        .map((m) => m.assertions),
    );

  it("measures the three-photo product page and the site-wide 404 from out/ on mobile", () => {
    expect(rc.ci.collect.staticDistDir).toBe("./out");
    expect(rc.ci.collect.url).toEqual([PRODUCT, NOT_FOUND]);
    expect(rc.ci.collect.settings?.formFactor ?? "mobile").toBe("mobile");
  });

  it.each([PRODUCT, NOT_FOUND])("fails %s below each shared threshold", (url) => {
    const a = forUrl(url);
    expect(a["total-byte-weight"]).toEqual(["error", { maxNumericValue: 512000 }]);
    expect(a["cumulative-layout-shift"]).toEqual(["error", { maxNumericValue: 0.1 }]);
    expect(a["categories:accessibility"]).toEqual(["error", { minScore: 0.95 }]);
  });

  // Spec §6 (revised 2026-12-05): the brand fonts cost ~0.3–0.5 s of simulated slow-4G LCP on
  // the product page, so its budget is 2.9 s (review 2026-12-05 F2); the 404 keeps 2.5 s.
  it.each([
    [PRODUCT, 2900],
    [NOT_FOUND, 2500],
  ])("holds LCP on %s to %i ms", (url, ms) => {
    expect(forUrl(url)["largest-contentful-paint"]).toEqual(["error", { maxNumericValue: ms }]);
  });

  it("asserts SEO on the product page only, per URL", () => {
    expect(rc.ci.assert.assertions).toBeUndefined();
    expect(forUrl(PRODUCT)["categories:seo"]).toEqual(["error", { minScore: 1 }]);
    expect(forUrl(NOT_FOUND)["categories:seo"]).toBeUndefined();
  });
});
