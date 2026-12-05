import { useTranslations } from "next-intl";
import { buttonClasses } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

// Rendered when a page inside a locale calls notFound() (e.g. an unknown product slug).
export default function LocaleNotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-5 py-24 text-center md:py-36">
      <p aria-hidden="true" className="font-serif text-7xl text-accent md:text-8xl">
        404
      </p>
      <h1 className="font-serif text-4xl font-medium tracking-tight text-accent md:text-5xl">{t("heading")}</h1>
      <Link className={buttonClasses("default")} href="/">
        {t("back")}
      </Link>
    </main>
  );
}
