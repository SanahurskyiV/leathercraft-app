import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import type { CardLabels } from "./components/product-card";

/** Card strings from the product page's messages, so a card matches its product page (AC-12). */
export async function getCardLabels(locale: Locale): Promise<CardLabels> {
  const t = await getTranslations({ locale, namespace: "ProductPage" });
  return {
    availability: {
      in_stock: t("availability.in_stock"),
      made_to_order: t("availability.made_to_order"),
      sold_out: t("availability.sold_out"),
    },
    price: (price) => t("price", { price }),
  };
}
