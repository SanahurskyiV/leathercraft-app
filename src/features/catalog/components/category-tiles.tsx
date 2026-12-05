import ExportedImage from "next-image-export-optimizer";
import type { PublishedCategory } from "@/lib/content";
import type { LinkComponent } from "./product-card";

// Home page category tiles (spec §5 Home page, Category photo): one per published category, in
// the owner's order, with the resolved photo (its own, else the first listed product's main
// photo) and the name; each opens the category page. The first row loads eagerly, the first
// photo with high fetch priority when the tiles hold the page's first photo; the rest lazily. On
// the home page the hero photo is the priority photo, so the tiles pass `priority={false}`.
// Warm sand: portrait 4:5 photos on a sand plate, the name in the serif below. No counts.

/** Tiles in the first row on phones: loaded eagerly. */
export const EAGER_TILES = 2;

const SIZES = "(min-width: 1024px) 22vw, (min-width: 768px) 33vw, 50vw";

export type CategoryTilesProps = {
  categories: Pick<PublishedCategory, "slug" | "title" | "photo">[];
  Link: LinkComponent;
  /** Whether the first tile's photo is the page's priority photo (default: yes). */
  priority?: boolean;
};

export function CategoryTiles({ categories, Link, priority = true }: CategoryTilesProps) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {categories.map((c, i) => (
        <li key={c.slug}>
          <Link
            href={`/catalog/${c.slug}/`}
            className="group flex flex-col gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <div className="aspect-[4/5] overflow-hidden rounded-sm bg-muted">
              <ExportedImage
                src={c.photo.src}
                alt={c.photo.alt}
                width={640}
                height={800}
                sizes={SIZES}
                loading={priority && i < EAGER_TILES ? "eager" : "lazy"}
                fetchPriority={priority && i === 0 ? "high" : undefined}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <span className="flex items-baseline justify-between gap-2 border-b border-divider pb-2">
              <span className="font-serif text-xl font-medium break-words group-hover:text-accent">{c.title}</span>
              <span aria-hidden="true" className="text-sm transition-transform group-hover:translate-x-1">
                →
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
