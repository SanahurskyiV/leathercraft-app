import { CategoryTiles, type CategoryTilesProps } from "./category-tiles";
import type { CardLabels, LinkComponent } from "./product-card";
import { ProductGrid, type ProductGridProps } from "./product-grid";

// The home page body (spec §5 Home page): a short introduction, a tile per published category,
// up to eight available products in listing order, and a link to the whole catalog. When no
// product is available the selection — heading included — is left out (AC-13). The selection
// sits below the tiles, so its photos load lazily and the first tile is the priority photo.

export type HomeViewProps = {
  heading: string;
  intro: string[];
  categoriesHeading: string;
  categories: CategoryTilesProps["categories"];
  selectionHeading: string;
  selection: ProductGridProps["products"];
  labels: CardLabels;
  Link: LinkComponent;
  catalogLinkLabel: string;
};

const H2 = "font-serif text-2xl font-semibold text-primary";

export function HomeView({
  heading,
  intro,
  categoriesHeading,
  categories,
  selectionHeading,
  selection,
  labels,
  Link,
  catalogLinkLabel,
}: HomeViewProps) {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 md:py-12">
      <div className="flex max-w-3xl flex-col gap-3">
        <h1 className="font-serif text-3xl font-semibold text-primary md:text-4xl">{heading}</h1>
        {intro.map((line) => (
          <p key={line} className="leading-relaxed">
            {line}
          </p>
        ))}
      </div>
      {categories.length > 0 && (
        <section aria-labelledby="home-categories" className="flex flex-col gap-4">
          <h2 id="home-categories" className={H2}>
            {categoriesHeading}
          </h2>
          <CategoryTiles categories={categories} Link={Link} />
        </section>
      )}
      {selection.length > 0 && (
        <section aria-labelledby="home-selection" className="flex flex-col gap-4">
          <h2 id="home-selection" className={H2}>
            {selectionHeading}
          </h2>
          <ProductGrid products={selection} labels={labels} Link={Link} eagerCount={0} priority={false} />
        </section>
      )}
      <p>
        <Link
          href="/catalog/"
          className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {catalogLinkLabel}
        </Link>
      </p>
    </main>
  );
}
