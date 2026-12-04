import Link from "next/link";
import "./globals.css";

// Global 404 (exported as out/404.html) for URLs outside any locale.
// It cannot use next-intl, so it carries both languages inline.
export default function GlobalNotFound() {
  return (
    <html lang="uk">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="font-serif text-3xl">Сторінку не знайдено · Page not found</h1>
        <p>
          <Link className="underline" href="/uk/">
            На головну
          </Link>{" "}
          ·{" "}
          <Link className="underline" href="/en/">
            Home
          </Link>
        </p>
      </body>
    </html>
  );
}
