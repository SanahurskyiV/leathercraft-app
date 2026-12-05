import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

/**
 * The locale-aware Link for listing cards, tiles and the category row, without prefetching:
 * a listing holds many links, and prefetching each target's payload would compete with the
 * card photos for bandwidth and blow the first-view budget (spec §6, sad §8 Photos / page weight).
 */
export function ListingLink(props: { href: string; className?: string; children?: ReactNode }) {
  return <Link {...props} prefetch={false} />;
}
