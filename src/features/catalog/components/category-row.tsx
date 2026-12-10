import type { LinkComponent } from "./product-card";

// The category row above the cards on the catalog and category pages (spec §5 Navigation): the
// same published categories in the same order as the home tiles, the current one marked.
// Wraps onto further lines on narrow screens; every link is a 44 px touch target.

export type CategoryRowProps = {
  categories: { slug: string; title: string }[];
  /** The category whose page this is; none on the catalog page. */
  current?: string;
  Link: LinkComponent;
  /** Accessible name of the navigation, e.g. "Categories". */
  label: string;
};

const BASE =
  "inline-flex min-h-11 items-center rounded-full border px-5 text-sm lowercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function CategoryRow({ categories, current, Link, label }: CategoryRowProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap justify-center gap-2">
        {categories.map((c) => {
          const active = c.slug === current;
          return (
            <li key={c.slug}>
              <Link
                href={`/catalog/${c.slug}/`}
                className={`${BASE} ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-highlight"}`}
                {...(active ? { "aria-current": "page" } : {})}
              >
                {c.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
