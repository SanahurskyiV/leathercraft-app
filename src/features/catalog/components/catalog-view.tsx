import { CategoryRow } from "./category-row";
import { EmptyCatalogNote, type EmptyCatalogNoteProps } from "./empty-catalog-note";
import type { CardLabels, LinkComponent } from "./product-card";
import { ProductGrid, type ProductGridProps } from "./product-grid";

// The body of a listing page (spec §5 Catalog page, Category page): heading, optional
// description, the category row, then the cards — or, when nothing is visible, the note.
// No paging, filters, sorting or counts. Presentational: the route passes data and strings.

export type CatalogViewProps = {
  heading: string;
  description?: string;
  categories: { slug: string; title: string }[];
  currentCategory?: string;
  categoriesLabel: string;
  products: ProductGridProps["products"];
  labels: CardLabels;
  Link: LinkComponent;
  /** Shown when no product is visible (the catalog page only). */
  empty?: EmptyCatalogNoteProps;
};

// A category page's heading in lower case, like the category row: a trial the owner asked to see
// (2026-12-10). The name keeps its capital in the markup and in the page title; delete the class
// to bring the capital back on screen.
const CATEGORY_HEADING_CASE = "lowercase";

export function CatalogView({
  heading,
  description,
  categories,
  currentCategory,
  categoriesLabel,
  products,
  labels,
  Link,
  empty,
}: CatalogViewProps) {
  return (
    <main className="mx-auto flex w-full max-w-[120rem] flex-col gap-8 px-3 py-12 md:gap-12 md:px-6 md:py-20 lg:px-10">
      <div className="flex flex-col items-center gap-4 px-2 text-center">
        <h1
          className={`font-serif text-4xl font-medium tracking-tight break-words text-accent md:text-6xl ${currentCategory ? CATEGORY_HEADING_CASE : ""}`}
        >
          {heading}
        </h1>
        {description && (
          <p className="max-w-2xl leading-relaxed whitespace-pre-line text-muted-foreground">{description}</p>
        )}
      </div>
      {categories.length > 0 && (
        <div className="flex justify-center px-2">
          <CategoryRow categories={categories} current={currentCategory} Link={Link} label={categoriesLabel} />
        </div>
      )}
      {products.length > 0 ? (
        <ProductGrid products={products} labels={labels} Link={Link} />
      ) : (
        empty && <EmptyCatalogNote {...empty} />
      )}
    </main>
  );
}
