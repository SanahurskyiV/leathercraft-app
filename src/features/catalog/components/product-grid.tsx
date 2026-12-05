import { ProductCard, type CardLabels, type LinkComponent, type ProductCardProps } from "./product-card";

// The cards of one listing, in the order the content layer gives (sad §8 Photos / page weight).
// Two columns on phones, three from md, four from lg. The first row at the widest layout is
// loaded eagerly (the first photo with high fetch priority, the likely LCP element); every other
// photo is lazy. A fixed aspect ratio in the card reserves space, so there is no layout shift.

/** Cards in the first row at the widest layout: loaded eagerly. */
export const EAGER_CARDS = 4;

const SIZES = "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw";

export type ProductGridProps = {
  products: ProductCardProps["product"][];
  labels: CardLabels;
  Link: LinkComponent;
  /** Cards loaded eagerly; 0 when the grid sits below the first screen (home selection). */
  eagerCount?: number;
  /** Whether the first photo is the page's priority photo. */
  priority?: boolean;
};

export function ProductGrid({ products, labels, Link, eagerCount = EAGER_CARDS, priority = true }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {products.map((product, i) => (
        <li key={product.slug}>
          <ProductCard
            product={product}
            labels={labels}
            Link={Link}
            eager={i < eagerCount}
            priority={priority && i === 0}
            sizes={SIZES}
          />
        </li>
      ))}
    </ul>
  );
}
