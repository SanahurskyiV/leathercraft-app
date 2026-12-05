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
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:py-12">
      <h1 className="font-serif text-3xl font-semibold break-words text-primary md:text-4xl">{heading}</h1>
      {description && <p className="max-w-3xl leading-relaxed whitespace-pre-line">{description}</p>}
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
