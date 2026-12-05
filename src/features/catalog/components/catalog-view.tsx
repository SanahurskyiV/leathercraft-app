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
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 md:gap-10 md:px-8 md:py-20">
      <div className="flex flex-col gap-4 border-b border-divider pb-8">
        <h1 className="font-serif text-4xl font-medium tracking-tight break-words text-accent md:text-6xl">
          {heading}
        </h1>
        {description && (
          <p className="max-w-2xl leading-relaxed whitespace-pre-line text-muted-foreground">{description}</p>
        )}
      </div>
      {categories.length > 0 && (
        <CategoryRow categories={categories} current={currentCategory} Link={Link} label={categoriesLabel} />
      )}
      {products.length > 0 ? (
        <ProductGrid products={products} labels={labels} Link={Link} />
      ) : (
        empty && <EmptyCatalogNote {...empty} />
      )}
    </main>
  );
}
