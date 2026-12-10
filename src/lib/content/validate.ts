import { isVisible, readRawCollection, type RawFile } from "./index";
import { MAX_PRODUCT_PHOTOS, categorySchema, productBaseSchema, productSchema, siteSettingsSchema } from "./schema";
import { readRawSiteSettings } from "./settings";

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

export type CatalogInput = {
  products: RawFile[];
  /** Slugs of the categories that exist (valid category files). */
  categories: string[];
  /** Category files to check field by field (review F4). */
  categoryFiles?: RawFile[];
  /** content/site.json: `null` = missing; omitted = not checked. */
  site?: RawFile | null;
  /** Today as YYYY-MM-DD; defaults to today in Europe/Kyiv when the gate runs (sad §8). */
  today?: string;
};

/** The calendar day of an instant in Kyiv time, as YYYY-MM-DD (spec §5 Date added). */
export function kyivToday(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

const MESSAGES: Record<string, string> = {
  title: "Потрібна назва українською.",
  description: "Потрібен опис українською.",
  price: "Ціна має бути цілим додатним числом гривень (наприклад, 1800).",
  availability: "Потрібно вказати наявність: в наявності, під замовлення або продано.",
  images: "Потрібне щонайменше одне фото, перш ніж товар з'явиться на сайті.",
  leadTimeDays: "Товар під замовлення має вказувати, за скільки днів його буде виготовлено (щонайменше 1 день).",
  category: "Потрібно вибрати категорію.",
  slug: "Адреса має бути латиницею в нижньому регістрі, слова через дефіс.",
  dateAdded: "Дата додавання має бути справжнім днем у форматі РРРР-ММ-ДД (наприклад, 2026-12-05).",
};

const PHOTO_FILE =
  "Фото має бути у форматі JPG, PNG або WebP, з назвою файлу латиницею без пробілів. Завантажте його знову через поле «Фото» в редакторі каталогу: редактор сам перетворить і перейменує файл.";

const TOO_MANY_PHOTOS = `У товару може бути не більше ${MAX_PRODUCT_PHOTOS} фото: головне й ще ${MAX_PRODUCT_PHOTOS - 1}. Приберіть зайві в полі «Фото».`;

const FUTURE_DATE =
  "Дата додавання не може бути в майбутньому: вкажіть сьогоднішній або попередній день (за київським часом).";

const SITE_MESSAGES: Record<string, string> = {
  instagramHandle:
    "Ім'я профілю Instagram має бути без @: лише латинські літери, цифри, крапка і підкреслення, до 30 символів.",
  giftWrapping: "Потрібен текст про подарункове пакування українською.",
  threadsHandle:
    "Ім'я профілю Threads має бути без @: лише латинські літери, цифри, крапка і підкреслення, до 30 символів.",
  tiktokHandle:
    "Ім'я профілю TikTok має бути без @: лише латинські літери, цифри, крапка і підкреслення, від 2 до 24 символів.",
  файл: "Файл налаштувань сайту content/site.json відсутній або пошкоджений.",
};

const BROKEN_FILE =
  "Файл пошкоджений: це не коректний JSON. Відкрийте його в редакторі каталогу і збережіть знову (або поверніть попередню версію).";

const CATEGORY_MESSAGES: Record<string, string> = {
  title: "Потрібна назва категорії українською.",
  description: "Опис категорії заповнений неправильно: потрібен український текст.",
  order: "Порядок має бути цілим числом від 0.",
  slug: MESSAGES.slug,
  image:
    "Фото категорії має бути завантажене через поле «Фото категорії» в редакторі каталогу (папка /images/categories/), у форматі JPG, PNG або WebP, з назвою файлу латиницею без пробілів.",
};

function messageFor(field: string): string {
  return MESSAGES[field] ?? `Поле «${field}» заповнене неправильно.`;
}

function topField(issuePath: readonly PropertyKey[]): string {
  return issuePath.length > 0 ? String(issuePath[0]) : "файл";
}

/** Pure check over already-read files: what the publication gate and the tests call. */
export function checkCatalog({
  products,
  categories,
  categoryFiles = [],
  site,
  today = kyivToday(),
}: CatalogInput): Reason[] {
  const known = new Set(categories);
  const reasons: Reason[] = [];
  const once = (product: string, field: string, message: string) => {
    if (!reasons.some((r) => r.product === product && r.field === field)) reasons.push({ product, field, message });
  };

  if (site === null) once("site", "файл", SITE_MESSAGES["файл"]);
  if (site) {
    const parsed = siteSettingsSchema.safeParse(site.data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = topField(issue.path);
        once("site", field, SITE_MESSAGES[field] ?? `Поле «${field}» заповнене неправильно.`);
      }
    }
  }

  for (const { file, data, invalidJson } of categoryFiles) {
    const product = `category:${file.replace(/\.json$/, "")}`;
    if (invalidJson) {
      once(product, "файл", BROKEN_FILE);
      continue;
    }
    const parsed = categorySchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = topField(issue.path);
        once(product, field, CATEGORY_MESSAGES[field] ?? `Поле «${field}» заповнене неправильно.`);
      }
    } else if (`${parsed.data.slug}.json` !== file) {
      once(product, "slug", `Адреса «${parsed.data.slug}» має збігатися з назвою файлу «${file}».`);
    }
  }

  for (const { file, data, invalidJson } of products) {
    const product = file.replace(/\.json$/, "");
    if (invalidJson) {
      once(product, "файл", BROKEN_FILE);
      continue;
    }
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
      for (const issue of visible.error.issues) {
        const field = topField(issue.path);
        const photos = field === "images" && issue.code === "too_big" ? TOO_MANY_PHOTOS : messageFor(field);
        add(field, field === "images" && issue.path.includes("src") ? PHOTO_FILE : photos);
      }
    }
    if (!base.success) continue;

    // Checked from the base data too, so it is reported even when other rules already fail.
    const { availability, leadTimeDays, category, dateAdded } = base.data;
    // Plain YYYY-MM-DD string comparison; a hidden product never reaches this point.
    if (dateAdded && dateAdded > today) add("dateAdded", FUTURE_DATE);
    if (availability === "made_to_order" && !(typeof leadTimeDays === "number" && leadTimeDays >= 1)) {
      add("leadTimeDays");
    }
    if (category && !known.has(category)) {
      add("category", `Категорії «${category}» немає в каталозі: виберіть наявну категорію.`);
    }
  }

  return reasons.sort((a, b) => a.product.localeCompare(b.product) || a.field.localeCompare(b.field));
}

/**
 * Checks one snapshot of the catalog's files — on disk or from a commit (the address guard,
 * review R2). The existing categories are the valid category files.
 */
export function checkCatalogFiles({
  products,
  categoryFiles,
  site,
}: {
  products: RawFile[];
  categoryFiles: RawFile[];
  site: RawFile | null;
}): Reason[] {
  const categories = categoryFiles.flatMap(({ file, data }) => {
    const parsed = categorySchema.safeParse(data);
    return parsed.success && `${parsed.data.slug}.json` === file ? [parsed.data.slug] : [];
  });
  return checkCatalog({ products, categories, categoryFiles, site });
}

/** Checks the catalog on disk (content/**): products, category files and site settings. */
export function validateCatalog(): Reason[] {
  return checkCatalogFiles({
    products: readRawCollection("products"),
    categoryFiles: readRawCollection("categories"),
    site: readRawSiteSettings(),
  });
}
