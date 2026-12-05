import ExportedImage from "next-image-export-optimizer";
import { buttonClasses } from "@/components/ui/button";
import { CategoryTiles, type CategoryTilesProps } from "./category-tiles";
import type { CardLabels, LinkComponent } from "./product-card";
import { ProductGrid, type ProductGridProps } from "./product-grid";

// The home page body (catalog-browsing spec §5 Home page; warm-sand spec §5). Layout after the
// Aveon reference the owner chose: a quiet linen rail with the introduction, the catalog button and
// the brand facts anchored at its foot, beside one large studio photo carrying a meta line and the
// headline. Below: a tile per published category, how ordering works in three numbered steps, the
// oxblood Direct strip, and up to eight available products with a link to the whole catalog. When
// no product is available the selection — heading included — is left out (AC-13). The hero photo
// is the page's priority photo (the LCP element); everything below loads lazily.

export type HomeFact = { label: string; text: string; href?: string };

export type HomeViewProps = {
  eyebrow: string;
  heading: string;
  /** The second, italic line of the headline. */
  headingAccent: string;
  intro: string[];
  ctaLabel: string;
  /** The short line over the photo, e.g. material / handmade / design. */
  meta: string[];
  photo: { src: string; alt: string };
  facts: HomeFact[];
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

const H2 = "font-serif text-3xl font-medium tracking-tight md:text-4xl";
const LABEL = "text-[0.6875rem] font-medium tracking-[0.16em] uppercase";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export function HomeView({
  eyebrow,
  heading,
  headingAccent,
  intro,
  ctaLabel,
  meta,
  photo,
  facts,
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
    <main className="flex flex-col">
      <section className="grid border-b border-divider md:min-h-[calc(100svh-4rem)] md:grid-cols-[minmax(18rem,24rem)_1fr]">
        <div className="relative aspect-[4/5] overflow-hidden bg-muted sm:aspect-[4/3] md:order-2 md:aspect-auto">
          <ExportedImage
            src={photo.src}
            alt={photo.alt}
            width={2000}
            height={1116}
            priority
            fetchPriority="high"
            sizes="(min-width: 768px) 75vw, 100vw"
            className="absolute inset-0 h-full w-full object-cover object-[72%_50%]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-primary/85 via-primary/15 to-transparent" />
          <p className={`absolute inset-x-0 top-0 hidden flex-wrap gap-x-2 gap-y-1 p-5 sm:flex md:p-8 ${LABEL}`}>
            {meta.map((item, i) => (
              <span key={item} className="flex gap-2">
                {i > 0 && <span aria-hidden="true">/</span>}
                {item}
              </span>
            ))}
          </p>
          <h1 className="absolute inset-x-0 bottom-0 p-5 font-serif text-5xl leading-[1.02] font-medium tracking-tight text-primary-foreground sm:text-6xl md:p-10 lg:text-7xl">
            <span className="block">{heading}</span>{" "}
            <span className="block font-serif-italic font-normal italic">{headingAccent}</span>
          </h1>
        </div>

        <div className="flex flex-col justify-between gap-12 px-5 py-10 md:order-1 md:border-r md:border-divider md:px-8">
          <div className="flex flex-col gap-6">
            <p className={`${LABEL} text-accent`}>{eyebrow}</p>
            <p className="font-serif text-2xl leading-snug tracking-tight md:text-[1.7rem]">{lead}</p>
            {rest.map((line) => (
              <p key={line} className="text-sm leading-relaxed text-muted-foreground">
                {line}
              </p>
            ))}
            <p>
              <Link href="/catalog/" className={buttonClasses("default")}>
                {ctaLabel} <Arrow />
              </Link>
            </p>
          </div>
          <dl className="flex flex-col gap-5 border-t border-divider pt-6 text-sm">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-1">
                <dt className={`${LABEL} text-accent`}>
                  <span aria-hidden="true">[ </span>
                  {fact.label}
                  <span aria-hidden="true"> ]</span>
                </dt>
                <dd className="leading-relaxed">
                  {fact.href ? (
                    <a
                      href={fact.href}
                      className={`inline-flex min-h-11 items-center underline decoration-border underline-offset-4 hover:text-accent ${FOCUS}`}
                    >
                      {fact.text}
                    </a>
                  ) : (
                    fact.text
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-5 py-16 md:gap-28 md:px-8 md:py-24">
        {categories.length > 0 && (
          <section aria-labelledby="home-categories" className="flex flex-col gap-8">
            <h2 id="home-categories" className={`${H2} border-b border-divider pb-4`}>
              {categoriesHeading}
            </h2>
            <CategoryTiles categories={categories} Link={Link} priority={false} />
          </section>
        )}

        <section aria-labelledby="home-steps" className="flex flex-col gap-8">
          <h2 id="home-steps" className={`${H2} border-b border-divider pb-4`}>
            {steps.heading}
          </h2>
          {/* The step numbers are CSS counters, not text: a listing shows no digits but prices. */}
          <ol className="grid gap-8 [counter-reset:step] md:grid-cols-3 md:gap-10">
            {steps.items.map((step) => (
              <li
                key={step.title}
                className="flex gap-4 [counter-increment:step] before:flex before:size-8 before:shrink-0 before:items-center before:justify-center before:rounded-full before:border before:border-border before:text-xs before:font-medium before:content-[counter(step)]"
              >
                <div className="flex flex-col gap-1">
                  <p className="font-medium">{step.title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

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

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16 md:px-8 md:py-24">
        {selection.length > 0 && (
          <section aria-labelledby="home-selection" className="flex flex-col gap-8">
            <h2 id="home-selection" className={`${H2} border-b border-divider pb-4`}>
              {selectionHeading}
            </h2>
            <ProductGrid products={selection} labels={labels} Link={Link} eagerCount={0} priority={false} />
          </section>
        )}
        <p>
          <Link href="/catalog/" className={buttonClasses("outline")}>
            {catalogLinkLabel} <Arrow />
          </Link>
        </p>
      </div>
    </main>
  );
}
