import localFont from "next/font/local";

// The brand typefaces, self-hosted (ADR-0001): committed Latin + Cyrillic woff2 subsets with
// `lnum` kept (src/app/fonts/, OFL.txt). Next hashes them under /_next/static/media/, preloads
// them and generates a metric-matched fallback, so text shows at once and the brand typefaces
// always replace it (font-display: swap; spec AC-04, CLS ≤ 0.1).
//
// Weight split, measured with `npm run check:brand-budget` (budget 150 KB with the logo):
// Cormorant Garamond 600 static 27.5 KB + Montserrat variable 300–500 30.9 KB = 58.4 KB.
// Three static Montserrat weights would weigh 55.1 KB, so the variable file wins.
// next/font names each family after its constant, so the constants carry the typeface names.

export const cormorantGaramond = localFont({
  src: "./fonts/cormorant-garamond-600.woff2",
  weight: "600",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "serif"],
  variable: "--font-brand-serif",
});

export const montserrat = localFont({
  src: "./fonts/montserrat-300-500.woff2",
  weight: "300 500",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Arial", "sans-serif"],
  variable: "--font-brand-sans",
});

/** Classes for <html>: they define the font variables the @theme typeface tokens read. */
export const fontVariables = `${cormorantGaramond.variable} ${montserrat.variable}`;
