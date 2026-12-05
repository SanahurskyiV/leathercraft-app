import localFont from "next/font/local";

// The brand typefaces, self-hosted (ADR-0001): committed Latin + Cyrillic woff2 subsets with
// `lnum` kept (src/app/fonts/, OFL.txt). Next hashes them under /_next/static/media/, preloads
// the main files and generates a metric-matched fallback, so text shows at once and the brand
// typefaces always replace it (font-display: swap; spec AC-04, CLS ≤ 0.1).
//
// Weight split, measured with `npm run check:brand-budget` (budget 150 KB with the logo):
// main files, preloaded on every page: Cormorant Garamond 600 static 21.2 KB + Montserrat
// variable 300–500 22.8 KB = 44.0 KB — Basic Latin; Cyrillic U+0400–045F, Ґґ, ʼ; the no-break
// space, «, », × and the dashes, quotes, •, …, €, ₴, №, ™ and minus in use.
// Latin-1 files, never preloaded: 7.2 KB + 8.2 KB — the rest of the Latin-1 Supplement (all of
// it but the no-break space, «, » and ×, which the main files carry), so the owner's é, ü, ½ or ® still render in the brand faces. Their faces
// carry a unicode-range, so a browser downloads them only for a page that uses such a
// character; the demo catalog uses none (review 2026-12-05-2 N1: product-page LCP).
// The subsetter keeps calt/liga/lnum/locl/kern (Cormorant) and ccmp/liga/locl/kern (Montserrat).
// Three static Montserrat weights would weigh more than the variable file, so it wins.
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

export const cormorantGaramondLatin1 = localFont({
  src: "./fonts/cormorant-garamond-600-latin1.woff2",
  weight: "600",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  // next/font accepts literals only; brand-fonts.test.ts checks both faces declare the same range
  declarations: [{ prop: "unicode-range", value: "U+00A1-00AA, U+00AC-00BA, U+00BC-00D6, U+00D8-00FF" }],
  variable: "--font-brand-serif-latin1",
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

export const montserratLatin1 = localFont({
  src: "./fonts/montserrat-300-500-latin1.woff2",
  weight: "300 500",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  // next/font accepts literals only; brand-fonts.test.ts checks both faces declare the same range
  declarations: [{ prop: "unicode-range", value: "U+00A1-00AA, U+00AC-00BA, U+00BC-00D6, U+00D8-00FF" }],
  variable: "--font-brand-sans-latin1",
});

/** Classes for <html>: they define the font variables the @theme typeface tokens read. */
export const fontVariables = [cormorantGaramond, cormorantGaramondLatin1, montserrat, montserratLatin1]
  .map((font) => font.variable)
  .join(" ");
