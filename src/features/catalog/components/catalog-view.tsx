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
      {/* Hidden on screen: the category row names the page (owner, 2026-12-11). It stays the
          page's h1 for search engines and screen readers. */}
      <h1 className="sr-only">{heading}</h1>
      {description && (
        <p className="mx-auto max-w-2xl px-2 text-center leading-relaxed whitespace-pre-line text-muted-foreground">
          {description}
        </p>
      )}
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
