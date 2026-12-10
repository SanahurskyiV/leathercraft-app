import type { ComponentType, ReactNode } from "react";
import ExportedImage from "next-image-export-optimizer";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import type { LocalizedProduct } from "@/lib/content";
import type { Availability } from "@/lib/content/schema";
import { photoTint } from "../photo-tint";

// Product card (spec §5 Product card): the main photo (portrait 4:5 on a white plate, the
// availability label on its corner), the name in small spaced capitals and the price in hryvnias
// (none when sold out), centred below in the gallery-shop layout; the whole card opens the product page. Presentational:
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
      className="group flex h-full flex-col bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-photo-tint" style={photoTint(main?.tint)}>
        {main && (
          <ExportedImage
            src={main.src}
            alt={main.alt}
            width={640}
            height={800}
            sizes={sizes}
            loading={eager || priority ? "eager" : "lazy"}
            placeholder="empty"
            fetchPriority={priority ? "high" : undefined}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        <Badge variant={AVAILABILITY_BADGE[product.availability]} className="absolute top-3 left-3">
          {labels.availability[product.availability]}
        </Badge>
      </div>
      <div className="flex flex-col items-center gap-1.5 px-3 pt-4 pb-5 text-center">
        <h3 className="text-xs leading-snug font-medium tracking-[0.12em] break-words uppercase group-hover:text-accent">
          {product.title}
        </h3>
        {!soldOut && <span className="text-sm text-accent">{labels.price(product.price)}</span>}
      </div>
    </Link>
  );
}
