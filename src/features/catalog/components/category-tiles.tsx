import ExportedImage from "next-image-export-optimizer";
import type { PublishedCategory } from "@/lib/content";
import type { LinkComponent } from "./product-card";

// Home page category tiles (spec §5 Home page, Category photo): one per published category, in
// the owner's order, with the resolved photo (its own, else the first listed product's main
// photo) and the name; each opens the category page. The first row loads eagerly, the first
// photo with high fetch priority (the likely LCP element); the rest lazily. No counts.

/** Tiles in the first row on phones: loaded eagerly. */
export const EAGER_TILES = 2;

const SIZES = "(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw";

export type CategoryTilesProps = {
  categories: Pick<PublishedCategory, "slug" | "title" | "photo">[];
  Link: LinkComponent;
};

export function CategoryTiles({ categories, Link }: CategoryTilesProps) {
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {categories.map((c, i) => (
        <li key={c.slug}>
          <Link
            href={`/catalog/${c.slug}/`}
            className="group flex flex-col gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <div className="aspect-square overflow-hidden rounded-lg bg-muted">
              <ExportedImage
                src={c.photo.src}
                alt={c.photo.alt}
                width={640}
                height={640}
                sizes={SIZES}
                loading={i < EAGER_TILES ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
              />
            </div>
            <span className="font-serif text-lg font-semibold break-words text-primary">{c.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
