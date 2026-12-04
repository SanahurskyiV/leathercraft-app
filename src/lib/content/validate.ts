import { isVisible, loadCategories, readRawCollection, type RawFile } from "./index";
import { productBaseSchema, productSchema } from "./schema";

// Publication rules → plain-Ukrainian reasons, one per product × field (spec §5, sad §8).
// Every reason fails the publication; all of them are collected so the owner sees every
// problem at once. Hidden products are exempt from the publication rules (AC-14), but every
// file must still meet the base shape. Address history (reuse / rename) is check-addresses.ts.

export type Reason = {
  /** The product's address: its file name without `.json`. */
  product: string;
  /** The top-level field that is wrong, e.g. "price". */
  field: string;
  /** Plain Ukrainian, ready to be shown to the business owner. */
  message: string;
};

export type CatalogInput = { products: RawFile[]; categories: string[] };

const MESSAGES: Record<string, string> = {
  title: "Потрібна назва українською.",
  description: "Потрібен опис українською.",
  price: "Ціна має бути цілим додатним числом гривень (наприклад, 1800).",
  availability: "Потрібно вказати наявність: в наявності, під замовлення або продано.",
  images: "Потрібне щонайменше одне фото, перш ніж товар з'явиться на сайті.",
  leadTimeDays: "Товар під замовлення має вказувати, за скільки днів його буде виготовлено (щонайменше 1 день).",
  category: "Потрібно вибрати категорію.",
  slug: "Адреса має бути латиницею в нижньому регістрі, слова через дефіс.",
};

function messageFor(field: string): string {
  return MESSAGES[field] ?? `Поле «${field}» заповнене неправильно.`;
}

function topField(issuePath: readonly PropertyKey[]): string {
  return issuePath.length > 0 ? String(issuePath[0]) : "файл";
}

/** Pure check over already-read files: what the publication gate and the tests call. */
export function checkCatalog({ products, categories }: CatalogInput): Reason[] {
  const known = new Set(categories);
  const reasons: Reason[] = [];

  for (const { file, data } of products) {
    const product = file.replace(/\.json$/, "");
    const seen = new Set<string>();
    const add = (field: string, message = messageFor(field)) => {
      if (seen.has(field)) return;
      seen.add(field);
      reasons.push({ product, field, message });
    };

    const raw = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>;
    const hidden = raw.hidden === true;

    const base = productBaseSchema.safeParse(data);
    if (!base.success && hidden) {
      // A hidden draft may be incomplete, but a file that breaks the base shape fails the build.
      for (const issue of base.error.issues) add(topField(issue.path));
      continue;
    }
    if (hidden || (base.success && !isVisible(base.data))) continue;

    if (typeof raw.slug === "string" && raw.slug !== product) {
      add("slug", `Адреса «${raw.slug}» має збігатися з назвою файлу «${file}».`);
    }

    const visible = productSchema.safeParse(data);
    if (!visible.success) {
      for (const issue of visible.error.issues) add(topField(issue.path));
    }
    if (!base.success) continue;

    // Checked from the base data too, so it is reported even when other rules already fail.
    const { availability, leadTimeDays, category } = base.data;
    if (availability === "made_to_order" && !(typeof leadTimeDays === "number" && leadTimeDays >= 1)) {
      add("leadTimeDays");
    }
    if (category && !known.has(category)) {
      add("category", `Категорії «${category}» немає в каталозі: виберіть наявну категорію.`);
    }
  }

  return reasons.sort((a, b) => a.product.localeCompare(b.product) || a.field.localeCompare(b.field));
}

/** Checks the catalog on disk (content/**). */
export function validateCatalog(): Reason[] {
  return checkCatalog({
    products: readRawCollection("products"),
    categories: loadCategories().map((c) => c.slug),
  });
}
