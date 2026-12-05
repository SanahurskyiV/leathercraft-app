import type { ComponentType, ReactNode } from "react";
import ExportedImage from "next-image-export-optimizer";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type { LocalizedProduct } from "@/lib/content";
import type { Availability } from "@/lib/content/schema";

// Product card (spec §5 Product card): the main photo, the name, the price in hryvnias (none when
// sold out) and the availability label; the whole card opens the product page. Presentational:
// strings and the locale-aware Link come in as props, so it renders in tests without next-intl.
// The date added is never rendered, and nothing here counts products (sad §8).

export type LinkComponent = ComponentType<{ href: string; className?: string; children?: ReactNode }>;

export type CardLabels = {
  availability: Record<Availability, string>;
  /** Formats a price in hryvnias, e.g. "1 800 грн". */
  price: (price: number) => string;
};

export const AVAILABILITY_BADGE: Record<Availability, BadgeVariant> = {
  in_stock: "default",
  made_to_order: "secondary",
  sold_out: "muted",
};

export type ProductCardProps = {
  product: Pick<LocalizedProduct, "slug" | "title" | "price" | "availability" | "images">;
  labels: CardLabels;
  Link: LinkComponent;
  /** Loads the photo eagerly (first row); otherwise lazily. */
  eager?: boolean;
  /** The likely LCP element: the first card's photo. */
  priority?: boolean;
  /** `sizes` of the photo, matching the grid columns. */
  sizes?: string;
};

export function ProductCard({ product, labels, Link, eager = false, priority = false, sizes }: ProductCardProps) {
  const soldOut = product.availability === "sold_out";
  const [main] = product.images;
  return (
    <Link
      href={`/products/${product.slug}/`}
      className="group flex h-full flex-col gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <div className="aspect-square overflow-hidden rounded-lg bg-muted">
        {main && (
          <ExportedImage
            src={main.src}
            alt={main.alt}
            width={640}
            height={640}
            sizes={sizes}
            loading={eager || priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
          />
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="font-serif text-lg leading-snug font-semibold break-words text-primary">{product.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={AVAILABILITY_BADGE[product.availability]}>{labels.availability[product.availability]}</Badge>
          {!soldOut && <span className="font-semibold text-primary">{labels.price(product.price)}</span>}
        </div>
      </div>
    </Link>
  );
}
