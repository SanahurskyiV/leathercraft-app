import localFont from "next/font/local";

// The brand typefaces, self-hosted (visual-identity ADR-0001; warm-sand ADR-0005): committed
// Latin + Cyrillic woff2 subsets with `lnum` kept (src/app/fonts/, OFL.txt). Next hashes them
// under /_next/static/media/, preloads the main files and generates a metric-matched fallback, so
// text shows at once and the brand typefaces always replace it (font-display: swap; CLS ≤ 0.1).
//
// Direction B «Warm sand»: Playfair Display for headings (an editorial high-contrast serif with a
// true italic for the hero's second line), Inter for text (a neutral grotesque). Playfair Display
// has a Reserved Font Name, so the subset files are renamed "Pundyk Display" inside (OFL.txt).
//
// Weight split, measured with `npm run check:brand-budget` (budget 150 KB with the logo):
// main files, preloaded on every page: Playfair Display 500 static 22.3 KB + Inter variable
// 400–600 (opsz pinned to 14) 24.1 KB = 46.4 KB — Basic Latin; Cyrillic U+0400–045F, Ґґ, ʼ; the
// no-break space, «, », × and the dashes, quotes, •, …, €, №, ™, →, minus in use (₴ in Inter only:
// Playfair Display has no hryvnia sign, and prices are written «грн»).
// Playfair Display Italic 400 is a headline subset (3.5 KB, never preloaded): only the glyphs of
// the three italic lines — Home.headingAccent in both languages and the English «Page not found»
// of the site-wide 404 — so the home page's LCP stays within 2.9 s (warm-sand §6). Italic text is
// a design element, never owner content; brand-fonts.test.ts fails if a message it renders gets a
// glyph the subset lacks.
// Latin-1 files, never preloaded: ≈ 7–10 KB each — the rest of the Latin-1 Supplement (all of it
// but the no-break space, «, » and ×, which the main files carry), so the owner's é, ü, ½ or ®
// still render in the brand faces. Their faces carry a unicode-range, so a browser downloads them
// only for a page that uses such a character; the demo catalog uses none.
// The subsetter keeps calt/liga/lnum/locl/kern.
// next/font names each family after its constant.

export const pundykDisplay = localFont({
  src: "./fonts/playfair-display-500.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Times New Roman",
  // The clone face (globals.css) carries the same metric overrides where Times New Roman is missing.
  fallback: ["pundykDisplay Clone Fallback", "Georgia", "serif"],
  variable: "--font-brand-serif",
});

export const pundykDisplayLatin1 = localFont({
  src: "./fonts/playfair-display-500-latin1.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  // next/font accepts literals only; brand-fonts.test.ts checks every Latin-1 face declares the same range
  declarations: [{ prop: "unicode-range", value: "U+00A1-00AA, U+00AC-00BA, U+00BC-00D6, U+00D8-00FF" }],
  variable: "--font-brand-serif-latin1",
});

export const pundykDisplayItalic = localFont({
  src: "./fonts/playfair-display-italic-400-headline.woff2",
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
  fallback: ["pundykDisplayItalic Clone Fallback", "Georgia", "serif"],
  variable: "--font-brand-serif-italic",
});

export const inter = localFont({
  src: "./fonts/inter-400-600.woff2",
  weight: "400 600",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["inter Clone Fallback", "Arial", "sans-serif"],
  variable: "--font-brand-sans",
});

export const interLatin1 = localFont({
  src: "./fonts/inter-400-600-latin1.woff2",
  weight: "400 600",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+00A1-00AA, U+00AC-00BA, U+00BC-00D6, U+00D8-00FF" }],
  variable: "--font-brand-sans-latin1",
});

/** Classes for <html>: they define the font variables the @theme typeface tokens read. */
export const fontVariables = [pundykDisplay, pundykDisplayLatin1, pundykDisplayItalic, inter, interLatin1]
  .map((font) => font.variable)
  .join(" ");
