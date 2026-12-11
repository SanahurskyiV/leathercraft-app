import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PAGE_SLUGS } from "../src/lib/content/pages";
import { categorySchema, pageSchema, productSchema, siteSettingsSchema } from "../src/lib/content/schema";

// The listing-budgets fixture (catalog-browsing ADR-0005): 200 visible products across five
// categories, mixed availability and dates, each with its own distinctly named photo (copies of
// the catalog's main photos, so browser caching cannot understate the page weight). Written through the
// current schema shape into a temporary content root that the build reads via CONTENT_DIR.
// Never committed; only the listing-budgets CI job runs it. Deterministic.
//
//   node --import ./scripts/register-ts.mjs scripts/generate-listing-fixture.ts [root]
//   → prints the content root; then CONTENT_DIR=<root> npm run build

/** Photo file names start with this, so the copies are easy to find and git-ignore. */
export const FIXTURE_PHOTO_PREFIX = "fixture-";

const PRODUCTS = 200;
const AVAILABILITY = ["in_stock", "made_to_order", "in_stock", "sold_out"] as const;
const CATEGORIES = [
  { slug: "large", uk: "Великі сумки", en: "Large bags" },
  { slug: "medium", uk: "Середні сумки", en: "Medium bags" },
  { slug: "small", uk: "Малі сумки", en: "Small bags" },
];
/** Fixed base day, so the fixture never depends on the clock (and is never in the future). */
const BASE_DAY = Date.UTC(2026, 0, 1);

export type FixtureOptions = {
  /** Content root to write (categories/, products/, pages/, site.json). */
  root: string;
  /** The site's public folder, where the photo copies go. */
  publicDir?: string;
  /** Photos to copy; defaults to the committed products' main photos (`<slug>-1.jpg`). */
  photoSources?: string[];
};

const write = (file: string, data: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
};

const pad = (n: number) => String(n).padStart(3, "0");

export function generateListingFixture({
  root,
  publicDir = path.join(process.cwd(), "public"),
  photoSources,
}: FixtureOptions): { root: string; products: number } {
  const sourceDir = path.join(process.cwd(), "public/images/products");
  const sources =
    photoSources ??
    fs
      .readdirSync(sourceDir)
      .filter((f) => !f.startsWith(FIXTURE_PHOTO_PREFIX) && /-1\.jpe?g$/i.test(f))
      .sort()
      .map((f) => path.join(sourceDir, f));
  if (sources.length === 0) throw new Error("No product photos to copy for the listing fixture");

  fs.rmSync(root, { recursive: true, force: true });
  const photoDir = path.join(publicDir, "images/products");
  fs.mkdirSync(photoDir, { recursive: true });

  write(
    path.join(root, "site.json"),
    siteSettingsSchema.parse({
      instagramHandle: "example_brand",
      giftWrapping: { uk: "Безкоштовне подарункове пакування.", en: "Free gift wrapping." },
    }),
  );

  // The footer pages: every build renders them.
  for (const slug of PAGE_SLUGS) {
    write(
      path.join(root, "pages", `${slug}.json`),
      pageSchema.parse({ title: { uk: slug }, description: { uk: slug }, body: { uk: slug } }),
    );
  }

  CATEGORIES.forEach((c, order) => {
    write(
      path.join(root, "categories", `${c.slug}.json`),
      categorySchema.parse({ slug: c.slug, title: { uk: c.uk, en: c.en }, order }),
    );
  });

  for (let i = 0; i < PRODUCTS; i++) {
    const slug = `fixture-product-${pad(i)}`;
    const category = CATEGORIES[i % CATEGORIES.length];
    const availability = AVAILABILITY[i % AVAILABILITY.length];
    const photo = `${FIXTURE_PHOTO_PREFIX}${pad(i)}.jpg`;
    fs.copyFileSync(sources[i % sources.length], path.join(photoDir, photo));
    // Every seventh product undated; the rest spread over the year before the base day.
    const dateAdded =
      i % 7 === 3 ? undefined : new Date(BASE_DAY - ((i * 37) % 365) * 86_400_000).toISOString().slice(0, 10);
    const product = productSchema.parse({
      slug,
      title: { uk: `${category.uk}: виріб ${pad(i)}`, en: `${category.en}: item ${pad(i)}` },
      description: {
        uk: "Згенерований товар для перевірки ваги сторінок.",
        en: "A generated item for page-weight checks.",
      },
      category: category.slug,
      price: 500 + ((i * 53) % 40) * 50,
      availability,
      ...(availability === "made_to_order" ? { leadTimeDays: 7 + (i % 14) } : {}),
      ...(dateAdded ? { dateAdded } : {}),
      images: [
        { src: `/images/products/${photo}`, alt: { uk: `Фото виробу ${pad(i)}`, en: `Photo of item ${pad(i)}` } },
      ],
    });
    write(path.join(root, "products", `${slug}.json`), product);
  }
  return { root, products: PRODUCTS };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(process.argv[2] ?? path.join(os.tmpdir(), "listing-fixture", "content"));
  const { products } = generateListingFixture({ root });
  console.error(`Listing fixture: ${products} products written to ${root}`);
  console.log(root);
}
