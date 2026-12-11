import ExportedImage from "next-image-export-optimizer";
import { getTranslations } from "next-intl/server";
import { ListingLink } from "@/components/listing-link";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type { Locale } from "@/i18n/routing";
import type { LocalizedProduct } from "@/lib/content";
import type { Availability } from "@/lib/content/schema";
import { DirectHandoff } from "./components/direct-handoff";
import { PhotoViewer, PhotoViewerTrigger } from "./components/photo-viewer";
import { photoTint } from "./photo-tint";
import { buildReadyMessage } from "./ready-message";

// SCR-01 Product page (server component). Everything the owner typed renders as text (sad §8
// Output encoding). Empty details are left out entirely (AC-13). A sold-out page keeps photos,
// description and details but drops price, lead time, embossing and gift wrapping (AC-06).

const BADGE: Record<Availability, BadgeVariant> = {
  in_stock: "default",
  made_to_order: "secondary",
  sold_out: "muted",
};

/** The main photo's frame: max-h-56 on phones (px); from md the column, at most 512 px wide. */
const MAIN_PHOTO_HEIGHT_PHONE = 224;
const COLUMN_MAX_WIDTH = 512;

/**
 * The main photo's `sizes`: as wide as it shows in its frame. On phones the photo fits a 224 px
 * tall frame, so its width follows its measured aspect ratio (4:5 until measured): a portrait
 * photo is ~180 px wide and a landscape one ~330 px, and one "100vw" would fetch a far larger file
 * than either needs (LCP budget). From md it fills the column's width, a portrait photo cropped
 * top and bottom.
 */
export function mainPhotoSizes(photo: { width?: number; height?: number }): string {
  const ratio = photo.width && photo.height ? photo.width / photo.height : 4 / 5;
  return `(min-width: 768px) min(50vw, ${COLUMN_MAX_WIDTH}px), min(100vw, ${Math.ceil(MAIN_PHOTO_HEIGHT_PHONE * ratio)}px)`;
}

export type ProductPageProps = {
  product: LocalizedProduct;
  locale: Locale;
  /** The product's category; its name links to the category page (catalog-browsing AC-08). */
  category?: { slug: string; title: string };
  giftWrapping: string;
  /** The brand's Instagram handle (site settings), for the Direct handoff. */
  instagramHandle: string;
};

export async function ProductPage({ product, locale, category, giftWrapping, instagramHandle }: ProductPageProps) {
  const t = await getTranslations({ locale, namespace: "ProductPage" });
  const tm = await getTranslations({ locale, namespace: "ProductPage.message" });
  const ts = await getTranslations({ locale, namespace: "Site" });
  const message = buildReadyMessage(
    {
      title: product.title,
      slug: product.slug,
      locale,
      availability: product.availability,
      embossing: product.embossing,
    },
    (key, values) => tm(key, values),
  );
  const soldOut = product.availability === "sold_out";
  const [main, ...rest] = product.images;

  const details = [
    product.materials && { id: "materials", label: t("details.materials"), value: product.materials },
    product.dimensions && { id: "dimensions", label: t("details.dimensions"), value: product.dimensions },
    product.colors.length > 0 && { id: "colors", label: t("details.colors"), value: product.colors.join(", ") },
  ].filter((d): d is { id: string; label: string; value: string } => Boolean(d));

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 sm:px-5 md:grid-cols-2 md:gap-x-16 md:gap-y-4 md:px-8 md:py-16">
      {/* Every photo opens the photo viewer (a small client island; the photos stay server-rendered). */}
      <PhotoViewer photos={product.images}>
        {/* Phones: main photo, then name and price (first screen, AC-02), then the other photos.
          Desktop: photos in the left column, details in the right. */}
        <section aria-label={t("photos")} className="md:col-start-1 md:row-start-1">
          {main && (
            <PhotoViewerTrigger index={0}>
              <ExportedImage
                src={main.src}
                alt={main.alt}
                width={main.width ?? 1200}
                height={main.height ?? 800}
                priority
                fetchPriority="high"
                placeholder="empty"
                sizes={mainPhotoSizes(main)}
                className="h-auto max-h-56 w-full rounded-sm bg-muted object-contain md:max-h-144 md:object-cover"
              />
            </PhotoViewerTrigger>
          )}
        </section>
        {rest.length > 0 && (
          // The other photos, all in one 4:5 frame (cropped to the centre) so the grid stays even.
          // They sit below the details on phones: skipped by layout until near the
          // screen, so they do not compete with the main photo for the first paint (LCP budget).
          <div className="grid grid-cols-2 gap-4 self-start [contain-intrinsic-size:auto_30rem] [content-visibility:auto] md:col-start-1 md:row-start-2">
            {rest.map((img, i) => (
              <PhotoViewerTrigger key={img.src} index={i + 1}>
                <ExportedImage
                  src={img.src}
                  alt={img.alt}
                  width={1200}
                  height={800}
                  sizes="(min-width: 768px) 25vw, 50vw"
                  placeholder="empty"
                  style={photoTint(img.tint)}
                  className="aspect-4/5 h-auto w-full rounded-sm bg-photo-tint object-cover"
                />
              </PhotoViewerTrigger>
            ))}
          </div>
        )}

        <section className="row-start-2 flex min-w-0 flex-col gap-4 md:col-start-2 md:row-span-2 md:row-start-1">
          {category && (
            <p data-testid="category" className="text-[0.6875rem] font-medium tracking-[0.16em] text-accent uppercase">
              <span className="sr-only">{t("category")}: </span>
              <ListingLink
                href={`/catalog/${category.slug}/`}
                className="-my-3 inline-block py-3 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {category.title}
              </ListingLink>
            </p>
          )}
          <h1 className="font-serif text-2xl leading-tight font-medium tracking-tight text-accent break-words md:text-4xl lg:text-5xl">
            {product.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <Badge data-testid="availability" variant={BADGE[product.availability]}>
              {t(`availability.${product.availability}`)}
            </Badge>
            {!soldOut && (
              <p data-testid="price" className="font-serif text-2xl font-medium text-accent md:text-3xl">
                {t("price", { price: product.price })}
              </p>
            )}
          </div>

          {product.availability === "made_to_order" && product.leadTimeDays !== undefined && (
            <p data-testid="lead-time">{t("leadTime", { days: product.leadTimeDays })}</p>
          )}

          <p className="leading-relaxed whitespace-pre-line">{product.description}</p>

          {details.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 border-t border-divider pt-5 text-sm">
              {details.map((d) => (
                <div key={d.id} data-testid={`detail-${d.id}`} className="contents">
                  <dt className="text-[0.6875rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                    {d.label}
                  </dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {!soldOut && (product.embossing || giftWrapping) && (
            <ul className="flex flex-col gap-1 text-sm">
              {product.embossing && <li data-testid="embossing">{t("embossing")}</li>}
              <li data-testid="gift-wrapping">{giftWrapping}</li>
            </ul>
          )}

          <DirectHandoff message={message} handle={instagramHandle} soldOut={soldOut} />

          <p data-testid="delivery" className="text-sm text-muted-foreground">
            {ts("delivery")}
          </p>
        </section>
      </PhotoViewer>
    </main>
  );
}
