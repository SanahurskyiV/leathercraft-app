import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkAddresses } from "./check-addresses";

// AC-11 / ADR-0003: a published address is never renamed and never given to another product.
// Every case runs against a scratch git repository in a temp dir.

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function tmp(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "addr-guard-"));
  dirs.push(d);
  return d;
}

function repo() {
  const cwd = tmp();
  const git = (...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString();
  git("init", "-q", "-b", "main");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  git("config", "commit.gpgsign", "false");
  const dir = path.join(cwd, "content", "products");
  fs.mkdirSync(dir, { recursive: true });
  const product = (slug: string, extra: Record<string, unknown> = {}) => ({
    slug,
    title: { uk: `Товар ${slug}` },
    description: { uk: "Опис товару з рослинно-дубленої шкіри ручної роботи." },
    category: "wallets",
    price: 1000,
    availability: "in_stock",
    images: [{ src: "/images/products/x.jpg" }],
    ...extra,
  });
  return {
    cwd,
    git,
    write(slug: string, extra: Record<string, unknown> = {}) {
      fs.writeFileSync(path.join(dir, `${slug}.json`), JSON.stringify(product(slug, extra), null, 2) + "\n");
    },
    remove(slug: string) {
      fs.rmSync(path.join(dir, `${slug}.json`));
    },
    commit(message: string) {
      git("add", "-A");
      git("commit", "-q", "--allow-empty", "-m", message);
    },
  };
}

const products = (reasons: { product: string }[]) => reasons.map((r) => r.product).sort();

describe("address guard", () => {
  it("passes a title or price change (the address is unchanged)", () => {
    const r = repo();
    r.write("wallet");
    r.commit("add");
    r.write("wallet", { title: { uk: "Нова назва" }, price: 2000 });
    r.commit("edit");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("fails when a published address is reused by another product", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.remove("wallet");
    r.commit("delete wallet");
    r.write("belt");
    r.commit("unrelated");
    r.write("wallet", { title: { uk: "Зовсім інший товар" }, description: { uk: "Інше." }, price: 50 });
    r.commit("reuse the address");
    const reasons = checkAddresses({ cwd: r.cwd });
    expect(products(reasons)).toEqual(["wallet"]);
    expect(reasons[0].field).toBe("slug");
    expect(reasons[0].message).toContain("wallet");
  });

  it("fails when a published product file is renamed, naming both addresses", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.git("mv", "content/products/wallet.json", "content/products/bifold-wallet.json");
    r.write("bifold-wallet");
    r.commit("rename");
    const reasons = checkAddresses({ cwd: r.cwd });
    expect(products(reasons)).toEqual(["bifold-wallet"]);
    expect(reasons[0].message).toContain("wallet");
    expect(reasons[0].message).toContain("bifold-wallet");
  });

  it("passes once a renamed product is renamed back", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.git("mv", "content/products/wallet.json", "content/products/bifold-wallet.json");
    r.write("bifold-wallet");
    r.commit("rename");
    r.git("mv", "content/products/bifold-wallet.json", "content/products/wallet.json");
    r.write("wallet");
    r.commit("rename back");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes hiding and showing a published product again", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish");
    r.write("wallet", { hidden: true });
    r.commit("hide");
    r.write("wallet", { hidden: false });
    r.commit("show");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a hidden draft deleted and recreated under a corrected address", () => {
    const r = repo();
    r.write("walet", { hidden: true, price: undefined, images: [] });
    r.commit("draft with a typo");
    r.remove("walet");
    r.commit("delete draft");
    r.write("wallet", { hidden: true });
    r.commit("recreate draft");
    r.write("wallet");
    r.commit("publish");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a hidden draft renamed in one commit before first publication", () => {
    const r = repo();
    r.write("walet", { hidden: true });
    r.commit("draft with a typo");
    r.git("mv", "content/products/walet.json", "content/products/wallet.json");
    r.write("wallet");
    r.commit("fix the address and publish");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a deleted product restored at its own address with the same content (review F2)", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.remove("wallet");
    r.commit("delete wallet");
    r.write("wallet");
    r.commit("restore wallet");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a git revert of a published product's deletion (review F2)", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.remove("wallet");
    r.commit("delete wallet");
    r.git("revert", "--no-edit", "HEAD");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("does not freeze an address on a visible version that broke the publication rules (review F3)", () => {
    const r = repo();
    r.write("walet", { hidden: true });
    r.commit("draft with a typo");
    r.write("walet", { images: [] });
    r.commit("made visible too early: no photos, the gate stopped it");
    r.write("walet", { hidden: true, images: [] });
    r.commit("hidden again");
    r.git("mv", "content/products/walet.json", "content/products/wallet.json");
    r.write("wallet", { hidden: true, images: [] });
    r.commit("fix the address");
    r.write("wallet");
    r.commit("publish");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("fails closed when there is no git history", () => {
    const cwd = tmp();
    fs.mkdirSync(path.join(cwd, "content", "products"), { recursive: true });
    const reasons = checkAddresses({ cwd });
    expect(reasons).toHaveLength(1);
    expect(reasons[0].message).toMatch(/перевірку адрес не вдалося виконати/i);
  });

  it("fails closed when a shallow clone cannot fetch the full history", () => {
    const r = repo();
    r.write("wallet");
    r.commit("one");
    r.write("wallet", { price: 1200 });
    r.commit("two");
    const clone = tmp();
    execFileSync("git", ["clone", "-q", "--depth", "1", `file://${r.cwd.split(path.sep).join("/")}`, clone], {
      stdio: "pipe",
    });
    execFileSync("git", ["remote", "remove", "origin"], { cwd: clone, stdio: "pipe" });
    const reasons = checkAddresses({ cwd: clone });
    expect(reasons).toHaveLength(1);
    expect(reasons[0].message).toMatch(/перевірку адрес не вдалося виконати/i);
  });
});
