import fs from "node:fs";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { describe, expect, it } from "vitest";

// The CI check (sad §7): full history for the address guard, the publication gate before the
// build (reasons in the job summary), the brand budget, Lighthouse budgets per URL (spec §6).

type Step = {
  name?: string;
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  if?: string;
  "continue-on-error"?: boolean;
};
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

  // Decided 2026-12-10: the main job's budgets now fail CI; the 200-product listing budgets stay
  // report-only (about 0.5 KB under the weight budget) until the below-the-fold photos are solved.
  it("fails CI on the main Lighthouse budgets; the listing budgets only report", () => {
    const lhci = (job: string) => ci.jobs[job].steps.find((s) => /lhci/.test(s.run ?? ""));
    expect(lhci("ci")?.["continue-on-error"]).toBeUndefined();
    expect(lhci("listing-budgets")?.["continue-on-error"]).toBe(true);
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
  const PRODUCT = "http://localhost/ua/products/olive-tote/";
  const NOT_FOUND = "http://localhost/404.html";
  const HOME = "http://localhost/ua/";
  const CATALOG = "http://localhost/ua/catalog/";
  const CATEGORY = "http://localhost/ua/catalog/large/";
  const LISTINGS = [HOME, CATALOG, CATEGORY];
  /** The assertions that apply to a URL: every matrix entry whose pattern matches it. */
  const forUrl = (url: string): Assertions =>
    Object.assign(
      {},
      ...(rc.ci.assert.assertMatrix ?? [])
        .filter((m) => new RegExp(m.matchingUrlPattern).test(url))
        .map((m) => m.assertions),
    );

  it("measures the product page, the 404 and the listing pages from out/ on mobile", () => {
    expect(rc.ci.collect.staticDistDir).toBe("./out");
    expect(rc.ci.collect.url).toEqual([PRODUCT, NOT_FOUND, ...LISTINGS]);
    expect(rc.ci.collect.settings?.formFactor ?? "mobile").toBe("mobile");
  });

  it.each([PRODUCT, NOT_FOUND, ...LISTINGS])("fails %s below each shared threshold", (url) => {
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
    [HOME, 3500],
    [CATALOG, 3500],
    [CATEGORY, 3500],
  ])("holds LCP on %s to %i ms", (url, ms) => {
    expect(forUrl(url)["largest-contentful-paint"]).toEqual(["error", { maxNumericValue: ms }]);
  });

  it("asserts SEO on the product and listing pages, not on the 404", () => {
    expect(rc.ci.assert.assertions).toBeUndefined();
    for (const url of [PRODUCT, ...LISTINGS]) expect(forUrl(url)["categories:seo"]).toEqual(["error", { minScore: 1 }]);
    expect(forUrl(NOT_FOUND)["categories:seo"]).toBeUndefined();
  });
});

describe("listing budgets on the 200-product fixture (catalog-browsing ADR-0005)", () => {
  type Job = { needs?: unknown; if?: string; env?: Record<string, string>; steps: Step[] };
  const jobs = ci.jobs as Record<string, Job>;
  const job = jobs["listing-budgets"];
  const runs = () => job.steps.map((s) => s.run ?? "");
  const at = (pred: (r: string) => boolean) => runs().findIndex(pred);

  it("is its own job, in parallel with the main CI job", () => {
    expect(job).toBeDefined();
    expect(job.needs).toBeUndefined();
  });

  it("generates the fixture, builds with CONTENT_DIR, then runs Lighthouse on its listing pages", () => {
    const generate = at((r) => r.includes("generate-listing-fixture"));
    const build = at((r) => r.includes("npm run build"));
    const lh = at((r) => /lhci/.test(r));
    expect(generate).toBeGreaterThanOrEqual(0);
    expect(generate).toBeLessThan(build);
    expect(build).toBeLessThan(lh);
    expect(runs()[generate]).toContain("CONTENT_DIR");
    expect(runs()[lh]).toContain("lighthouserc.listing-budgets.json");
    expect(job.steps.find((s) => s.uses?.startsWith("actions/checkout"))?.with?.["fetch-depth"]).toBe(0);
  });

  it("is the only job that sets CONTENT_DIR", () => {
    for (const [name, other] of Object.entries(jobs)) {
      if (name === "listing-budgets") continue;
      expect(JSON.stringify(other), name).not.toContain("CONTENT_DIR");
    }
  });

  it("holds the fixture's catalog and one category page to the LCP and transfer-size budgets", () => {
    const rc = JSON.parse(fs.readFileSync(path.join(root, "lighthouserc.listing-budgets.json"), "utf8")) as {
      ci: {
        collect: { staticDistDir: string; url: string[]; settings?: { formFactor?: string } };
        assert: { assertions: Record<string, [string, Record<string, number>]> };
      };
    };
    expect(rc.ci.collect.staticDistDir).toBe("./out");
    expect(rc.ci.collect.url).toEqual(["http://localhost/ua/catalog/", "http://localhost/ua/catalog/large/"]);
    expect(rc.ci.collect.settings?.formFactor ?? "mobile").toBe("mobile");
    expect(rc.ci.assert.assertions["largest-contentful-paint"]).toEqual(["error", { maxNumericValue: 3500 }]);
    expect(rc.ci.assert.assertions["total-byte-weight"]).toEqual(["error", { maxNumericValue: 512000 }]);
  });
});
