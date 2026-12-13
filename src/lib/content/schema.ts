import { z } from "zod";

// Content schemas (ADR-0002): content/** JSON files are validated at build time.
// An invalid file throws in zod.parse and fails the build — content never ships half-broken.
// Any change here ships with public/admin/config.yml and the demo content in the same commit;
// schema.test.ts fails if they drift.
//
// Products have two layers (feature ADR-0002): a lenient BASE schema every file must meet, so a
// hidden draft may be incomplete, and the strict VISIBLE schema (the publication rules), applied
// only where `hidden` is not true.

/** Public identity: lowercase latin kebab-case, identical across locales, equal to the file name. */
export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase kebab-case");

/** A localized string: Ukrainian is required (primary), English falls back to Ukrainian. */
export const localizedSchema = z.object({
  uk: z.string().trim().min(1),
  en: z.string().trim().optional(),
});
export type Localized = z.infer<typeof localizedSchema>;

function isBlankLocalized(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (typeof value === "object" && !Array.isArray(value)) {
    const uk = (value as { uk?: unknown }).uk;
    return uk === undefined || uk === null || (typeof uk === "string" && uk.trim() === "");
  }
  return false;
}

/** The editor may save an emptied field as "" or { uk: "" }: a blank `uk` means absent. */
const optionalLocalized = z.preprocess((v) => (isBlankLocalized(v) ? undefined : v), localizedSchema.optional());

/** "" or null from the editor means absent for scalar keys too. */
function blankToUndefined<T extends z.ZodType>(schema: T) {
  return z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());
}

/** Blank colour entries are dropped, so an emptied list row never renders. */
const colorsSchema = z.preprocess(
  (v) => (Array.isArray(v) ? v.filter((c) => !isBlankLocalized(c)) : v),
  z.array(localizedSchema).default([]),
);

/**
 * A plain calendar day, `YYYY-MM-DD`, no time or time zone (feature SAD §4 D). Only orders
 * listings; never rendered. An impossible day (2026-02-30) fails the shape.
 */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD")
  .refine((v) => {
    const [y, m, d] = v.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, "date must be a real calendar day");

/**
 * A photo path the build can serve: a format the image optimizer turns into WebP sizes (JPEG, PNG,
 * WebP) and a file name of latin letters, digits, dot, dash and underscore. A HEIC photo from a
 * phone is copied as is and does not show in most browsers, and a space in the name breaks the
 * srcset, so a phone downloads the largest size. The editor converts and renames uploads
 * (public/admin/config.yml media_libraries), so this only catches a file added another way.
 */
export function webPhotoPath(folder: string) {
  const name = new RegExp(`^${folder}[A-Za-z0-9][A-Za-z0-9._-]*\\.(jpe?g|png|webp)$`, "i");
  return z.string().regex(name, "photo must be a JPEG, PNG or WebP with a latin file name and no spaces");
}

/** A category's own photo (feature ADR-0004): kept in its own folder so unpublished ones can be pruned. */
export const categoryImageSchema = z.object({
  /** Path under /images/categories/, e.g. "/images/categories/large-bags.jpg". */
  src: webPhotoPath("/images/categories/"),
  /** The photo description, separate from the category description. Blank = absent. */
  alt: optionalLocalized,
});

function isBlankImage(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "object" && !Array.isArray(value)) {
    const src = (value as { src?: unknown }).src;
    return src === undefined || src === null || (typeof src === "string" && src.trim() === "");
  }
  return false;
}

export const categorySchema = z.object({
  slug: slugSchema,
  title: localizedSchema,
  description: localizedSchema.optional(),
  order: z.number().int().nonnegative().default(0),
  /** An emptied photo ({ src: "" }) reads as no photo. */
  image: z.preprocess((v) => (isBlankImage(v) ? undefined : v), categoryImageSchema.optional()),
});
export type Category = z.infer<typeof categorySchema>;

export const productImageSchema = z.object({
  /** Path under /images/products/, e.g. "/images/products/large-tote-1.jpg". */
  src: z.string().startsWith("/images/products/"),
  /** Optional: an empty description falls back to the product title in the page's locale. */
  alt: optionalLocalized,
});

/** Mixed assortment (roadmap D1, settled in the product-page spec). */
export const availabilitySchema = z.enum(["in_stock", "made_to_order", "sold_out"]);
export type Availability = z.infer<typeof availabilitySchema>;

/** Base layer: every product file, hidden drafts included. Checks shapes only. */
export const productBaseSchema = z.object({
  slug: slugSchema,
  /** Absent = visible. The editor creates new products hidden. */
  hidden: z.boolean().optional(),
  title: optionalLocalized,
  description: optionalLocalized,
  category: blankToUndefined(slugSchema),
  /** Price in UAH, whole hryvnias (enforced by the visible layer). */
  price: blankToUndefined(z.number()),
  availability: blankToUndefined(availabilitySchema),
  images: z.array(productImageSchema).default([]),
  materials: optionalLocalized,
  dimensions: optionalLocalized,
  /** For information only — never a selectable variant. */
  colors: colorsSchema,
  /** The model name the owner gives every colour of one bag; never shown. Products with the same
   *  model, case aside, lead «You may also like» on each other's pages (owner, 2026-12-13). */
  model: blankToUndefined(z.string().trim()),
  /** Days to make a made-to-order item; ignored for other availabilities. */
  leadTimeDays: blankToUndefined(z.number().int()),
  /** Name embossing offered. */
  embossing: blankToUndefined(z.boolean()),
  /** Orders listings only, never shown (feature SAD §4 D). Absent = after the dated products. */
  dateAdded: blankToUndefined(dateSchema),
});
export type ProductBase = z.infer<typeof productBaseSchema>;

/** Photos per product: the main one plus four more (decided with the owner, 2026-12-09). */
export const MAX_PRODUCT_PHOTOS = 5;

/** Visible layer: the publication rules (spec §5) every product that is not hidden must meet. */
export const productSchema = productBaseSchema
  .extend({
    title: localizedSchema,
    description: localizedSchema,
    category: slugSchema,
    price: z.number().int().positive(),
    availability: availabilitySchema,
    images: z
      .array(productImageSchema.extend({ src: webPhotoPath("/images/products/") }))
      .min(1)
      .max(MAX_PRODUCT_PHOTOS),
  })
  .superRefine((p, ctx) => {
    if (p.availability === "made_to_order" && !(typeof p.leadTimeDays === "number" && p.leadTimeDays >= 1)) {
      ctx.addIssue({ code: "custom", path: ["leadTimeDays"], message: "made-to-order product needs leadTimeDays ≥ 1" });
    }
  });
export type Product = z.infer<typeof productSchema>;

/** content/site.json: brand-wide settings the owner can edit. */
export const siteSettingsSchema = z.object({
  instagramHandle: z.string().regex(/^[A-Za-z0-9._]{1,30}$/, "instagramHandle must be an Instagram username"),
  giftWrapping: localizedSchema,
  /** The brand's Threads profile (same username rules as Instagram). Blank = no Threads link. */
  threadsHandle: blankToUndefined(
    z.string().regex(/^[A-Za-z0-9._]{1,30}$/, "threadsHandle must be a Threads username"),
  ),
  /** The brand's TikTok profile. Blank = no TikTok link. */
  tiktokHandle: blankToUndefined(z.string().regex(/^[A-Za-z0-9._]{2,24}$/, "tiktokHandle must be a TikTok username")),
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;

/** content/pages/<slug>.json: a text page the owner edits (delivery and payment, about me). */
export const pageSchema = z.object({
  title: localizedSchema,
  /** The search and share preview text. */
  description: localizedSchema,
  /** The page text in Markdown: headings, lists, paragraphs, bold, italic and links. */
  body: localizedSchema,
});
export type Page = z.infer<typeof pageSchema>;
