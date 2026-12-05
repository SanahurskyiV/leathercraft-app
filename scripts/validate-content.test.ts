import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { RawFile } from "../src/lib/content/index";
import { runGate } from "./validate-content";

const fixturesDir = path.join(process.cwd(), "src/lib/content/__fixtures__");
const fixture = (name: string): RawFile => ({
  file: name,
  data: JSON.parse(fs.readFileSync(path.join(fixturesDir, name), "utf8")) as unknown,
});

function summaryFile(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gate-summary-"));
  return path.join(dir, "summary.md");
}

describe("publication gate", () => {
  it("fails on a broken catalog and writes every reason to the job summary in Ukrainian", () => {
    const summary = summaryFile();
    const out: string[] = [];
    const code = runGate({
      catalog: {
        products: [
          fixture("visible-no-photos.json"),
          fixture("made-to-order-no-lead-time.json"),
          fixture("unknown-category.json"),
          fixture("hidden-incomplete.json"),
        ],
        categories: ["wallets"],
      },
      summaryPath: summary,
      print: (line) => out.push(line),
    });
    expect(code).not.toBe(0);
    const text = fs.readFileSync(summary, "utf8");
    expect(text).toContain("Публікацію зупинено");
    expect(text).toMatch(/- \*\*visible-no-photos\*\* — фото — .*фото/);
    expect(text).toMatch(/- \*\*made-to-order-no-lead-time\*\* — строк виготовлення — /);
    expect(text).toMatch(/- \*\*unknown-category\*\* — категорія — .*belts/);
    expect(text).not.toContain("hidden-incomplete");
    expect(out.join("\n")).toContain("visible-no-photos");
  });

  it("stops on a visible product dated in the future, naming it in the summary (AC-06)", () => {
    const summary = summaryFile();
    const out: string[] = [];
    const code = runGate({
      catalog: { products: [fixture("future-date-visible.json")], categories: ["wallets"] },
      summaryPath: summary,
      print: (line) => out.push(line),
    });
    expect(code).not.toBe(0);
    expect(fs.readFileSync(summary, "utf8")).toMatch(
      /- \*\*future-date-visible\*\* — дата додавання — .*не може бути в майбутньому/,
    );
  });

  it("prints to stdout only when not in GitHub Actions", () => {
    const out: string[] = [];
    const code = runGate({
      catalog: { products: [fixture("visible-no-photos.json")], categories: ["wallets"] },
      summaryPath: undefined,
      print: (line) => out.push(line),
    });
    expect(code).toBe(1);
    expect(out.some((l) => l.includes("visible-no-photos"))).toBe(true);
  });

  it("passes the demo catalog (with its hidden incomplete draft) and the repo's address history", () => {
    const out: string[] = [];
    expect(runGate({ summaryPath: undefined, print: (line) => out.push(line) })).toBe(0);
  });

  it("runs as a plain node script and exits 0 on the demo content", () => {
    const stdout = execFileSync(
      process.execPath,
      ["--import", "./scripts/register-ts.mjs", "scripts/validate-content.ts"],
      { cwd: process.cwd(), env: { ...process.env, GITHUB_STEP_SUMMARY: "" }, stdio: "pipe" },
    ).toString();
    expect(stdout).toMatch(/перевірку пройдено/i);
  });
});
