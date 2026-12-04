import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

// Placeholder home page and the first UI precedent: every page sets its locale,
// reads copy from messages/, and declares canonical + hreflang alternates.
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `/${locale}/`,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, `/${l}/`])),
        "x-default": `/${routing.defaultLocale}/`,
      },
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-24 text-center">
      <h1 className="font-serif text-4xl font-semibold text-primary">{t("heading")}</h1>
      <p className="text-muted-foreground">{t("tagline")}</p>
    </main>
  );
}
