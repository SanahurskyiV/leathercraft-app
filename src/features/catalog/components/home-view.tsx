import ExportedImage from "next-image-export-optimizer";
import { buttonClasses } from "@/components/ui/button";
import { CategoryTiles, type CategoryTilesProps } from "./category-tiles";
import { LoopingVideo } from "./looping-video";
import type { CardLabels, LinkComponent } from "./product-card";
import { ProductGrid, type ProductGridProps } from "./product-grid";

// The home page body (catalog-browsing spec §5 Home page; warm-sand spec §5), in the gallery-shop
// layout the owner chose on 2026-12-05: a full-width photo with the headline, the introduction and
// the catalog link centred over it; then one row of up to four available products on white plates, a
// row of four short films from the workshop (2 × 2 on phones, as in the reference shop) with the
// second line of the introduction under it, a tile per published
// category, how ordering works in three numbered steps and the oxblood Direct strip. When no
// product is available the selection — heading included — is left out (AC-13). The hero photo is
// the page's priority photo (the LCP element); everything below loads lazily.

export type HomeViewProps = {
  heading: string;
  /** The second, italic line of the headline. */
  headingAccent: string;
  intro: string[];
  ctaLabel: string;
  photo: { src: string; alt: string };
  /** Four short films between the selection and the categories: a muted looping video over its
   *  poster frame, loaded only near the viewport (ADR-0005). Without a video only the poster shows. */
  films: { poster: { src: string; alt: string }; video?: string }[];
  categoriesHeading: string;
  categories: CategoryTilesProps["categories"];
  steps: { heading: string; items: { title: string; text: string }[] };
  direct: { label: string; handle: string; href: string };
  selectionHeading: string;
  selection: ProductGridProps["products"];
  labels: CardLabels;
  Link: LinkComponent;
  catalogLinkLabel: string;
};

const H2 = "text-center font-serif text-3xl font-medium tracking-tight text-accent md:text-5xl";
const LABEL = "text-[0.6875rem] font-medium tracking-[0.16em] uppercase";
// Wide: the photo grids run almost edge to edge, as in the reference shop.
const SECTION = "mx-auto flex w-full max-w-[120rem] flex-col gap-10 px-3 md:gap-14 md:px-6 lg:px-10";

// The hero photo (3:2) covers its section, so it shows wider than the screen whenever the
// section is taller than 2:3: on phones its height is 118 % of 100svh - 4rem, its width 1.5 times
// that (~3.5 screen widths at 390 × 844), and at least 318 % of the screen (below). "100vw"
// fetched the 828 px file; now phones get the largest one (1920 px, deviceSizes), made from the
// owner's original photo.
const HERO_SIZES = "(max-width: 767px) max(318vw, calc(177vh - 113px)), max(100vw, calc(150vh - 96px))";

// Phones show a narrow strip of the photo, which must fall between its two doors: the half-open
// door on the left ends at ~29.5 % of its width, the door edge on the right starts at ~62 %
// (owner feedback 2026-12-11; e2e/home-hero.spec.ts). The photo's right edge is pushed 38.5 % of
// its own width past the screen's, so the strip ends at 61.5 %; and the photo is at least 318 %
// of the screen wide (a short phone would show more of it), so the strip starts after 30 %.
// These numbers belong to this photo: a new hero photo needs them measured again.
const HERO_PHONE = "right-0 w-auto max-w-none min-w-[318%] translate-x-[38.5%] object-[100%_0%]";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export function HomeView({
  heading,
  headingAccent,
  intro,
  ctaLabel,
  photo,
  films,
  categoriesHeading,
  categories,
  steps,
  direct,
  selectionHeading,
  selection,
  labels,
  Link,
  catalogLinkLabel,
}: HomeViewProps) {
  const [lead, ...rest] = intro;
  return (
    <main className="flex flex-col gap-20 md:gap-32">
      <section className="relative h-[calc(100svh-4rem)] min-h-[34rem] overflow-hidden bg-muted">
        <ExportedImage
          src={photo.src}
          alt={photo.alt}
          width={2560}
          height={1706}
          priority
          fetchPriority="high"
          placeholder="empty"
          sizes={HERO_SIZES}
          className={`absolute top-0 h-[118%] object-cover ${HERO_PHONE} md:inset-0 md:h-full md:w-full md:min-w-0 md:translate-x-0 md:object-[50%_100%]`}
        />
        {/* Phones: the text sits at the top, over the dark curtain, so it never covers the bag in
            the middle of the photo, and the photo is 118 % of the section's height, top-aligned:
            less bed below, the bag a little lower and larger (owner feedback 2026-12-10). From md
            the whole photo fills the section and the text sits at the bottom. */}
        <div className="absolute inset-0 bg-linear-to-b from-foreground/70 via-foreground/15 to-transparent md:bg-linear-to-t md:from-foreground/75 md:via-foreground/20 md:to-foreground/10" />
        <div className="absolute inset-x-0 top-0 flex flex-col items-center gap-3 px-5 pt-[9svh] text-center text-primary-foreground md:top-auto md:gap-4 md:bottom-0 md:pt-0 md:pb-10">
          <h1 className="font-serif text-5xl leading-[1.02] font-medium tracking-tight sm:text-6xl lg:text-7xl">
            <span className="block">{heading}</span>{" "}
            <span className="block font-serif-italic font-normal italic">{headingAccent}</span>
          </h1>
          {/* One line from sm (~500 px wide); on phones it cannot fit, so it breaks into two even lines. */}
          <p className={`text-balance sm:whitespace-nowrap ${LABEL}`}>{lead}</p>
          <Link
            href="/catalog/"
            className="inline-flex min-h-11 items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase underline underline-offset-8 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
          >
            {ctaLabel} <Arrow />
          </Link>
        </div>
      </section>

      {selection.length > 0 && (
        // One row of four from md (the grid's own md step is three columns); two by two on phones.
        <section aria-labelledby="home-selection" className={`${SECTION} md:[&>ul]:grid-cols-4`}>
          <h2 id="home-selection" className={H2}>
            {selectionHeading}
          </h2>
          <ProductGrid products={selection} labels={labels} Link={Link} eagerCount={0} priority={false} />
        </section>
      )}
      <p className="-mt-10 text-center md:-mt-20">
        <Link href="/catalog/" className={buttonClasses("outline")}>
          {catalogLinkLabel} <Arrow />
        </Link>
      </p>

      <section data-testid="home-films" className="flex flex-col items-center gap-10 md:gap-14">
        {/* Far below the hero: the browser skips the frames (and their lazy photos) until the
            visitor scrolls near, so they do not compete with the hero photo (LCP budget). */}
        <ul className="grid w-full grid-cols-2 [contain-intrinsic-size:auto_50rem] [content-visibility:auto] md:grid-cols-4">
          {films.map((film) => (
            <li key={film.poster.src} className="relative aspect-[4/5] overflow-hidden bg-muted">
              <ExportedImage
                src={film.poster.src}
                alt={film.poster.alt}
                width={1000}
                height={1250}
                sizes="(min-width: 768px) 25vw, 50vw"
                loading="lazy"
                placeholder="empty"
                className="absolute inset-0 h-full w-full object-cover"
              />
              {film.video && (
                <LoopingVideo
                  src={film.video}
                  className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
                />
              )}
            </li>
          ))}
        </ul>
        {rest.map((line) => (
          <p key={line} className="max-w-3xl px-6 text-center font-serif text-2xl leading-snug text-accent md:text-4xl">
            {line}
          </p>
        ))}
      </section>

      {categories.length > 0 && (
        <section aria-labelledby="home-categories" className={SECTION}>
          <h2 id="home-categories" className={H2}>
            {categoriesHeading}
          </h2>
          <CategoryTiles categories={categories} Link={Link} priority={false} />
        </section>
      )}

      <section aria-labelledby="home-steps" className={SECTION}>
        <h2 id="home-steps" className={H2}>
          {steps.heading}
        </h2>
        {/* The step numbers are CSS counters, not text: a listing shows no digits but prices. */}
        <ol className="grid gap-10 text-center [counter-reset:step] md:grid-cols-3">
          {steps.items.map((step) => (
            <li
              key={step.title}
              className="flex flex-col items-center gap-3 [counter-increment:step] before:font-serif before:text-4xl before:text-accent before:content-[counter(step)]"
            >
              <p className={`${LABEL} text-foreground`}>{step.title}</p>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <a
        href={direct.href}
        className="group bg-accent text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent-foreground"
      >
        <span className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          <span className={LABEL}>{direct.label}</span>
          <span className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline">@{direct.handle}</span>
            <span className="transition-transform group-hover:translate-x-1">
              <Arrow />
            </span>
          </span>
        </span>
      </a>
    </main>
  );
}
