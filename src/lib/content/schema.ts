import { z } from "zod";

// Content schemas (ADR-0002): content/** JSON files are validated at build time.
// An invalid file throws in zod.parse and fails the build — content never ships half-broken.
// Any change here ships with public/admin/config.yml and the demo content in the same commit;
// schema.test.ts fails if they drift.

/** Public identity: lowercase latin kebab-case, identical across locales, equal to the file name. */
export const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be lowercase kebab-case");

/** A localized string: Ukrainian is required (primary), English falls back to Ukrainian. */
export const localizedSchema = z.object({
  uk: z.string().trim().min(1),
  en: z.string().trim().optional(),
});
export type Localized = z.infer<typeof localizedSchema>;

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
  alt: localizedSchema,
});

/**
 * Availability states are provisional: whether the assortment is one-of-a-kind, serial or
 * made-to-order is an open decision (roadmap D1), settled in the product-page spec.
 */
export const availabilitySchema = z.enum(["in_stock", "made_to_order", "sold_out"]);
export type Availability = z.infer<typeof availabilitySchema>;

export const productSchema = z.object({
  slug: slugSchema,
  title: localizedSchema,
  description: localizedSchema,
  category: slugSchema,
  /** Price in UAH, whole hryvnias. */
  price: z.number().int().positive(),
  availability: availabilitySchema,
  images: z.array(productImageSchema).default([]),
});
export type Product = z.infer<typeof productSchema>;
