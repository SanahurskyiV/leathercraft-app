import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { checkCatalog, validateCatalog, type CatalogInput, type Reason } from "../src/lib/content/validate";
import { checkAddresses } from "./check-addresses";

// The publication gate (feature ADR-0001, sad §4 B): runs before every build — in the
// Cloudflare build and in CI — so a visible product that breaks a publication rule, or a reused /
// renamed address, stops the publication and the previous deployment stays live. Each reason is
// printed and, inside GitHub Actions, appended to the job summary in plain Ukrainian.
// Deterministic: the same commit always gives the same verdict.

const FIELD_NAMES: Record<string, string> = {
  title: "назва",
  description: "опис",
  price: "ціна",
  availability: "наявність",
  images: "фото",
  leadTimeDays: "строк виготовлення",
  category: "категорія",
  slug: "адреса",
  instagramHandle: "профіль Instagram",
  giftWrapping: "подарункове пакування",
  order: "порядок",
  dateAdded: "дата додавання",
  image: "фото категорії",
};

export type GateOptions = {
  /** The catalog to check; defaults to content/** on disk. */
  catalog?: CatalogInput;
  /** Repository root for the address history; defaults to the current directory. */
  cwd?: string;
  /** Markdown job summary to append to; defaults to $GITHUB_STEP_SUMMARY. */
  summaryPath?: string;
  print?: (line: string) => void;
};

const fieldName = (field: string) => FIELD_NAMES[field] ?? field;

export function formatSummary(reasons: Reason[]): string {
  const lines = [
    "## Публікацію зупинено",
    "",
    "Сайт і далі показує попередню повну версію. Виправте ці товари в редакторі каталогу і збережіть знову:",
    "",
    ...reasons.map((r) => `- **${r.product}** — ${fieldName(r.field)} — ${r.message}`),
    "",
  ];
  return lines.join("\n");
}

export function runGate({
  catalog,
  cwd,
  summaryPath = process.env.GITHUB_STEP_SUMMARY || undefined,
  print = console.log,
}: GateOptions = {}): number {
  let reasons: Reason[];
  try {
    reasons = [...(catalog ? checkCatalog(catalog) : validateCatalog()), ...checkAddresses({ cwd })];
  } catch (error) {
    reasons = [{ product: "*", field: "файл", message: `Каталог не вдалося прочитати: ${String(error)}` }];
  }

  if (reasons.length === 0) {
    print("Публікація: перевірку пройдено — усі видимі товари відповідають правилам, адреси не змінено.");
    return 0;
  }

  print(`Публікацію зупинено: ${reasons.length} причин(и).`);
  for (const r of reasons) print(`  ${r.product} — ${fieldName(r.field)} — ${r.message}`);
  if (summaryPath) fs.appendFileSync(summaryPath, formatSummary(reasons) + "\n");
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runGate();
}
