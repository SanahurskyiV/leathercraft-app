import type { Locale } from "@/i18n/routing";
import type { Availability } from "@/lib/content/schema";
import { productUrl } from "@/lib/site";

// The ready Direct message (spec §5): in the page's language, always names the product and
// links to its page. In stock → a request to buy; made to order → an order request; sold out →
// a question about a similar item. When name embossing is offered and the product is not sold
// out, it invites the visitor to add the initials they want. Templates live in
// messages/{uk,en}.json (ProductPage.message); the title is plain text, never markup.

export type ReadyMessageKey = "buy" | "order" | "similar" | "initials";
export type ReadyMessageTranslator = (key: ReadyMessageKey, values: { title: string }) => string;

export type ReadyMessageInput = {
  title: string;
  slug: string;
  locale: Locale;
  availability: Availability;
  embossing: boolean;
};

const INTENT: Record<Availability, ReadyMessageKey> = {
  in_stock: "buy",
  made_to_order: "order",
  sold_out: "similar",
};

export function buildReadyMessage(
  { title, slug, locale, availability, embossing }: ReadyMessageInput,
  t: ReadyMessageTranslator,
): string {
  const lines = [t(INTENT[availability], { title }), productUrl(locale, slug)];
  // Last, so the pasted message ends right where the visitor types the initials.
  if (embossing && availability !== "sold_out") lines.push(t("initials", { title }));
  return lines.join("\n");
}
