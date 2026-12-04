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

export const categorySchema = z.object({
  slug: slugSchema,
  title: localizedSchema,
  description: localizedSchema.optional(),
  order: z.number().int().nonnegative().default(0),
});
export type Category = z.infer<typeof categorySchema>;

export const productImageSchema = z.object({
  /** Path under /images/products/, e.g. "/images/products/wallet-1.jpg". */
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
  /** Days to make a made-to-order item; ignored for other availabilities. */
  leadTimeDays: blankToUndefined(z.number().int()),
  /** Name embossing offered. */
  embossing: blankToUndefined(z.boolean()),
});
export type ProductBase = z.infer<typeof productBaseSchema>;

/** Visible layer: the publication rules (spec §5) every product that is not hidden must meet. */
export const productSchema = productBaseSchema
  .extend({
    title: localizedSchema,
    description: localizedSchema,
    category: slugSchema,
    price: z.number().int().positive(),
    availability: availabilitySchema,
    images: z.array(productImageSchema).min(1),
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
});
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
