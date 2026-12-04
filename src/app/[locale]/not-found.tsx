import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// Rendered when a page inside a locale calls notFound() (e.g. an unknown product slug).
export default function LocaleNotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-24 text-center">
      <h1 className="font-serif text-3xl font-semibold text-primary">{t("heading")}</h1>
      <Link
        className="inline-flex min-h-11 items-center self-center text-primary underline underline-offset-4"
        href="/"
      >
        {t("back")}
      </Link>
    </main>
  );
}
