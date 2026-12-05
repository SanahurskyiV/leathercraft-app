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
  // A deployable catalog needs its category and the site settings (review R2).
  fs.mkdirSync(path.join(cwd, "content", "categories"), { recursive: true });
  fs.writeFileSync(
    path.join(cwd, "content", "categories", "wallets.json"),
    JSON.stringify({ slug: "wallets", title: { uk: "Гаманці" } }),
  );
  fs.writeFileSync(
    path.join(cwd, "content", "site.json"),
    JSON.stringify({ instagramHandle: "example_brand", giftWrapping: { uk: "Пакування." } }),
  );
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
    writeCategory(slug: string, extra: Record<string, unknown> = {}) {
      fs.writeFileSync(
        path.join(cwd, "content", "categories", `${slug}.json`),
        JSON.stringify({ slug, title: { uk: `Категорія ${slug}` }, ...extra }, null, 2) + "\n",
      );
    },
    removeCategory(slug: string) {
      fs.rmSync(path.join(cwd, "content", "categories", `${slug}.json`));
    },
    /** Renames a category file and its slug in one commit-to-be. */
    renameCategory(from: string, to: string, extra: Record<string, unknown> = {}) {
      git("mv", `content/categories/${from}.json`, `content/categories/${to}.json`);
      fs.writeFileSync(
        path.join(cwd, "content", "categories", `${to}.json`),
        JSON.stringify({ slug: to, title: { uk: `Категорія ${from}` }, ...extra }, null, 2) + "\n",
      );
    },
    commit(message: string) {
      git("add", "-A");
      git("commit", "-q", "--allow-empty", "-m", message);
    },
  };
}

const products = (reasons: { product: string }[]) => reasons.map((r) => r.product).sort();

describe("address guard", { timeout: 30_000 }, () => {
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

  it("passes the original restored after a blocked reuse attempt was removed (review R1)", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    const original = fs.readFileSync(path.join(r.cwd, "content/products/wallet.json"), "utf8");
    r.remove("wallet");
    r.commit("delete wallet");
    r.write("wallet", { title: { uk: "Інший товар" }, price: 50 });
    r.commit("reuse attempt (blocked)");
    r.remove("wallet");
    r.commit("remove the reuse attempt");
    fs.writeFileSync(path.join(r.cwd, "content/products/wallet.json"), original);
    r.commit("restore the original from history");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("still blocks a reuse attempt that is not removed", () => {
    const r = repo();
    r.write("wallet");
    r.commit("publish wallet");
    r.remove("wallet");
    r.commit("delete wallet");
    r.write("wallet", { title: { uk: "Інший товар" }, price: 50 });
    r.commit("reuse attempt");
    expect(products(checkAddresses({ cwd: r.cwd }))).toEqual(["wallet"]);
  });

  it("does not freeze an address from a commit the gate stopped for another file (review R2)", () => {
    const r = repo();
    r.write("walet");
    r.write("broken", { images: [] });
    r.commit("valid walet, but broken is visible without photos: the gate stops this commit");
    r.git("mv", "content/products/walet.json", "content/products/wallet.json");
    r.write("wallet");
    r.remove("broken");
    r.commit("fix the address and drop the broken product");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("does not freeze an address while content/site.json is broken (review R2)", () => {
    const r = repo();
    fs.writeFileSync(path.join(r.cwd, "content/site.json"), "{}");
    r.write("walet");
    r.commit("site settings broken: the gate stops this commit");
    r.git("mv", "content/products/walet.json", "content/products/wallet.json");
    r.write("wallet");
    fs.writeFileSync(
      path.join(r.cwd, "content/site.json"),
      JSON.stringify({ instagramHandle: "example_brand", giftWrapping: { uk: "Пакування." } }),
    );
    r.commit("fix the address and the settings");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("freezes the address once a fixed catalog deploys, even if only the settings changed", () => {
    const r = repo();
    fs.writeFileSync(path.join(r.cwd, "content/site.json"), "{}");
    r.write("walet");
    r.commit("blocked by the settings");
    fs.writeFileSync(
      path.join(r.cwd, "content/site.json"),
      JSON.stringify({ instagramHandle: "example_brand", giftWrapping: { uk: "Пакування." } }),
    );
    r.commit("settings fixed: walet goes live");
    r.git("mv", "content/products/walet.json", "content/products/wallet.json");
    r.write("wallet");
    r.commit("rename after publication");
    expect(products(checkAddresses({ cwd: r.cwd }))).toEqual(["wallet"]);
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

// AC-10 / AC-11 / feature ADR-0003 (catalog-browsing): a category's address is frozen at its first
// publication — the first deployable commit in which a visible product points to it.
// Each case makes several commits and replays the history per commit: slow on Windows under load.
describe("category address guard (AC-10, AC-11, QG-2)", { timeout: 30_000 }, () => {
  const categories = (reasons: { product: string }[]) =>
    reasons.map((r) => r.product).filter((p) => p.startsWith("category:"));

  it("passes an address corrected before the category's first publication", () => {
    const r = repo();
    r.write("wallet");
    r.writeCategory("bets");
    r.write("belt", { category: "bets", hidden: true });
    r.commit("draft category with a typo, only a hidden product");
    r.renameCategory("bets", "belts");
    r.write("belt", { category: "belts", hidden: true });
    r.commit("fix the category address");
    r.write("belt", { category: "belts" });
    r.commit("publish the category");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("stops a category address changed after first publication, naming both addresses (AC-10)", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.renameCategory("belts", "leather-belts");
    r.write("belt", { category: "leather-belts" });
    r.commit("rename the category address");
    const reasons = checkAddresses({ cwd: r.cwd });
    expect(categories(reasons)).toEqual(["category:leather-belts"]);
    expect(reasons[0].field).toBe("slug");
    expect(reasons[0].message).toContain("«belts»");
    expect(reasons[0].message).toContain("«leather-belts»");
    expect(reasons[0].message).toMatch(/ніколи не змінюється/);
    expect(reasons[0].message).toMatch(/не передається іншій категорії/);
  });

  it("passes a new category reusing a published address while all its products are hidden", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.remove("belt");
    r.removeCategory("belts");
    r.commit("drop belts");
    r.writeCategory("belts", { title: { uk: "Зовсім інша категорія" }, order: 7 });
    r.write("strap", { category: "belts", hidden: true, title: { uk: "Ремінець" } });
    r.commit("new category takes the address, only hidden products");
    expect(categories(checkAddresses({ cwd: r.cwd }))).toEqual([]);
  });

  it("stops the same reuse once a product in the new category is visible (AC-10)", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.remove("belt");
    r.removeCategory("belts");
    r.commit("drop belts");
    r.writeCategory("belts", { title: { uk: "Зовсім інша категорія" }, order: 7 });
    r.write("strap", { category: "belts", hidden: true, title: { uk: "Ремінець" } });
    r.commit("new category takes the address");
    r.write("strap", { category: "belts", title: { uk: "Ремінець" } });
    r.commit("make its product visible");
    const reasons = checkAddresses({ cwd: r.cwd });
    expect(categories(reasons)).toEqual(["category:belts"]);
    expect(reasons.find((x) => x.product === "category:belts")!.message).toMatch(/не передається іншій категорії/);
  });

  it("keeps the address of a category emptied and filled again", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.write("belt", { category: "belts", hidden: true });
    r.commit("empty belts");
    r.write("belt", { category: "belts" });
    r.commit("fill belts again");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a category name change: the address stays (AC-11)", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.writeCategory("belts", { title: { uk: "Шкіряні ремені", en: "Leather belts" } });
    r.commit("rename the category");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("passes a deleted category restored with the same content at its own address", () => {
    const r = repo();
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("publish belts");
    r.write("belt", { category: "wallets" });
    r.removeCategory("belts");
    r.commit("drop belts");
    r.writeCategory("belts");
    r.write("belt", { category: "belts" });
    r.commit("restore belts");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });

  it("does not stop a product address change because of an unrelated category", () => {
    const r = repo();
    r.writeCategory("shoppers");
    r.commit("an empty category");
    r.write("wallet");
    r.commit("publish wallet");
    expect(checkAddresses({ cwd: r.cwd })).toEqual([]);
  });
});
