import ExportedImage from "next-image-export-optimizer";
import { getTranslations } from "next-intl/server";
import { ListingLink } from "@/components/listing-link";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type { Locale } from "@/i18n/routing";
import type { LocalizedProduct } from "@/lib/content";
import type { Availability } from "@/lib/content/schema";
import { getCardLabels } from "./card-labels";
import { AfterLoad } from "./components/after-load";
import { DirectHandoff } from "./components/direct-handoff";
import { PhotoViewer, PhotoViewerTrigger } from "./components/photo-viewer";
import { ProductCard } from "./components/product-card";
import { photoTint } from "./photo-tint";
import { buildReadyMessage } from "./ready-message";

// SCR-01 Product page (server component). Everything the owner typed renders as text (sad §8
// Output encoding). Empty details are left out entirely (AC-13). A sold-out page keeps photos,
// description and details but drops price and gift wrapping (AC-06).

const BADGE: Record<Availability, BadgeVariant> = {
  in_stock: "default",
  made_to_order: "secondary",
  sold_out: "muted",
};

// The photos on phones (owner, 2026-12-12): one strip that scrolls sideways, every photo in a 4:5
// frame that snaps into place, the next one peeking in at the right edge (as in the reference
// shop). A photo is 82 % of the screen wide, but at most 40 % of its height tall-wise (4:5), so
// on a short phone the name and price still fit the first screen (AC-02). From md the main photo
// fills the left column and the others sit in a two-column grid below it. Only the main photo is
// in the first load: the others come once the page has loaded (AfterLoad, ADR-0005), showing their
// frame in the photo's average colour until then.
const PHONE_PHOTO = "w-[min(82%,40svh)] shrink-0 snap-start md:w-auto";
const PHONE_PHOTO_SIZES = "min(82vw, 40vh)";
const MAIN_PHOTO_SIZES = `(min-width: 768px) min(50vw, 512px), ${PHONE_PHOTO_SIZES}`;
const OTHER_PHOTO_SIZES = `(min-width: 768px) 25vw, ${PHONE_PHOTO_SIZES}`;
// A related card is 42 % of a phone screen wide (two and a bit in view), a quarter of the row from md.
const RELATED_CARD = "w-[42%] shrink-0 snap-start md:w-[calc((100%-2.25rem)/4)]";
const RELATED_SIZES = "(min-width: 768px) 25vw, 42vw";
// The phone accordions: a closed <details> hides its content; from md `::details-content` shows it
// and the summary row is hidden.
const ACCORDION =
  "group border-t border-divider md:border-0 md:[&::details-content]:block md:[&::details-content]:[content-visibility:visible]";
const SUMMARY =
  "flex min-h-14 cursor-pointer list-none items-center justify-between font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:hidden [&::-webkit-details-marker]:hidden";

/** The default down-chevron; it turns up while its accordion is open. */
function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

const OTHER_PHOTO_FRAME = "aspect-4/5 h-auto w-full rounded-sm bg-photo-tint object-cover";

export type ProductPageProps = {
  product: LocalizedProduct;
  locale: Locale;
  /** The product's category; its name links to the category page (catalog-browsing AC-08). */
  category?: { slug: string; title: string };
  giftWrapping: string;
  /** The brand's Instagram handle (site settings), for the Direct handoff. */
  instagramHandle: string;
  /** «You may also like»: the same model in other colours, then its category; may be empty. */
  related: LocalizedProduct[];
};

export async function ProductPage({
  product,
  locale,
  category,
  giftWrapping,
  instagramHandle,
  related,
}: ProductPageProps) {
  const t = await getTranslations({ locale, namespace: "ProductPage" });
  const tm = await getTranslations({ locale, namespace: "ProductPage.message" });
  const ts = await getTranslations({ locale, namespace: "Site" });
  const message = buildReadyMessage(
    {
      title: product.title,
      slug: product.slug,
      locale,
      availability: product.availability,
    },
    (key, values) => tm(key, values),
  );
  const soldOut = product.availability === "sold_out";
  const labels = await getCardLabels(locale);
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
        {/* Phones: the photo strip, then name and price (first screen, AC-02). Desktop: photos in
          the left column, details in the right. The strip runs to the right edge of the screen. */}
        <section
          aria-label={t("photos")}
          className="-mr-4 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pr-4 [scrollbar-width:none] sm:-mr-5 sm:pr-5 md:col-start-1 md:row-start-1 md:mr-0 md:grid md:snap-none md:grid-cols-2 md:gap-4 md:self-start md:overflow-visible md:pr-0"
        >
          {main && (
            <div className={`${PHONE_PHOTO} md:col-span-2`}>
              <PhotoViewerTrigger index={0}>
                <ExportedImage
                  src={main.src}
                  alt={main.alt}
                  width={main.width ?? 1200}
                  height={main.height ?? 800}
                  priority
                  fetchPriority="high"
                  placeholder="empty"
                  sizes={MAIN_PHOTO_SIZES}
                  style={photoTint(main.tint)}
                  className="aspect-4/5 h-auto w-full rounded-sm bg-photo-tint object-cover md:aspect-auto md:max-h-144"
                />
              </PhotoViewerTrigger>
            </div>
          )}
          {rest.map((img, i) => (
            <div key={img.src} className={PHONE_PHOTO}>
              <PhotoViewerTrigger index={i + 1}>
                <AfterLoad fallback={<span style={photoTint(img.tint)} className={`block ${OTHER_PHOTO_FRAME}`} />}>
                  <ExportedImage
                    src={img.src}
                    alt={img.alt}
                    width={1200}
                    height={800}
                    sizes={OTHER_PHOTO_SIZES}
                    placeholder="empty"
                    style={photoTint(img.tint)}
                    className={OTHER_PHOTO_FRAME}
                  />
                </AfterLoad>
              </PhotoViewerTrigger>
            </div>
          ))}
        </section>

        <section className="row-start-2 flex min-w-0 flex-col gap-4 md:col-start-2 md:row-start-1">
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

          {/* Two text styles here (owner, 2026-12-14): the accordion titles, and their content at one
            size (labels muted). The notes around the Direct block share one small muted style. */}
          {/* Phones (owner, 2026-12-14): «Description» and «Details» are accordions, the description open and the details closed, a
            chevron that turns on opening; native <details>, no script. From md both stay open with no
            summary row: details first, then the description on its linen panel. */}
          <div className="flex flex-col border-b border-divider md:gap-4 md:border-0">
            <details open className={ACCORDION}>
              <summary className={SUMMARY}>
                {t("sections.description")}
                <Chevron />
              </summary>
              <p
                data-testid="description"
                className="pb-5 text-sm leading-relaxed whitespace-pre-line md:rounded-sm md:bg-highlight md:px-5 md:py-4"
              >
                {product.description}
              </p>
            </details>
            {details.length > 0 && (
              <details className={`${ACCORDION} md:order-first`}>
                <summary className={SUMMARY}>
                  {t("sections.details")}
                  <Chevron />
                </summary>
                <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-8 gap-y-3 pb-5 text-sm md:border-t md:border-divider md:pt-5 md:pb-0">
                  {details.map((d) => (
                    <div key={d.id} data-testid={`detail-${d.id}`} className="contents">
                      <dt className="text-muted-foreground">{d.label}</dt>
                      <dd>{d.value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </div>
          {/* Other colours (owner, 2026-12-13): every bag can be made in a colour not on the site. */}
          <p data-testid="other-colors" className="text-sm text-muted-foreground">
            {t("otherColors")}
          </p>

          <DirectHandoff message={message} handle={instagramHandle} soldOut={soldOut} />

          {/* Gift wrapping and delivery stand below the Direct block (owner, 2026-12-14). */}
          {!soldOut && giftWrapping && (
            <p data-testid="gift-wrapping" className="text-sm text-muted-foreground">
              {giftWrapping}
            </p>
          )}
          <p data-testid="delivery" className="-mt-2 text-sm text-muted-foreground">
            {ts("delivery")}
          </p>
        </section>
      </PhotoViewer>

      {/* Below the product: the same model in its other colours, then the rest of its category, as
        catalog cards (owner, 2026-12-13) in one row that scrolls sideways and snaps, the next card
        peeking in at the right edge like the photo strip; on desktop all four fit. Like the other
        photos it comes once the page has loaded (AfterLoad, ADR-0005): its photos started with the
        main one and pushed it past the LCP budget. */}
      {related.length > 0 && (
        <AfterLoad fallback={null}>
          <section
            aria-labelledby="related-heading"
            className="row-start-3 mt-12 flex min-w-0 flex-col gap-6 md:col-span-2 md:row-start-2 md:mt-16 md:gap-10"
          >
            <h2
              id="related-heading"
              className="text-center font-serif text-2xl font-medium tracking-tight text-accent md:text-4xl"
            >
              {t("related")}
            </h2>
            <ul className="-mr-4 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pr-4 [scrollbar-width:none] sm:-mr-5 sm:pr-5 md:mr-0 md:gap-3 md:pr-0">
              {related.map((p) => (
                <li key={p.slug} className={RELATED_CARD}>
                  <ProductCard product={p} labels={labels} Link={ListingLink} sizes={RELATED_SIZES} />
                </li>
              ))}
            </ul>
          </section>
        </AfterLoad>
      )}
    </main>
  );
}
