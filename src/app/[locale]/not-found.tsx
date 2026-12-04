import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

// Rendered when a page inside a locale calls notFound() (e.g. an unknown product slug).
export default function LocaleNotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-24 text-center">
      <h1 className="font-serif text-3xl">{t("heading")}</h1>
      <Link className="underline" href="/">
        {t("back")}
      </Link>
    </main>
  );
}
