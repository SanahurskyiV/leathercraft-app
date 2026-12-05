---
status: Draft
owner: "developer"
reviewers: ["business owner"]
updated_at: "2026-12-05"
feature_size: "S"
---

# Spec — warm-sand (redesign of the shipped visual identity)

> **Glossary:** [CONTEXT](../../../CONTEXT.md)
> **Changes:** [`visual-identity`](../visual-identity/spec.md) (shipped, roadmap step 9) — its palette,
> typefaces and the look of the site frame are replaced; its mechanisms (self-hosted fonts, role
> tokens, the inline wordmark slot, one prop-driven frame in both 404 views) stay.
> **Inputs:** the owner's verdict on the shipped look (2026-12-05: "looks like a skeleton"); three
> directions shown (A espresso, B warm sand, C gallery) → **B chosen**; three home-page references
> (Runner, Aveon, Bugonia) → **Aveon chosen, with the oxblood of the logo as the accent**; the
> owner's introduction post and Instagram profile (natural Italian leather, bright designer bags,
> belts and accessories; the logo is a white serif on oxblood leather).

## 1. Context

The visual-identity step gave the site a terracotta header, a white page and Cormorant Garamond. The
owner saw it and asked to forget those colours: the page read as a skeleton — a flat terracotta bar,
small text, pale flat photo plates. The demo photos (flat drawn plates) are a large part of that.

The committed approach: direction B «Warm sand» — a linen page, sand surfaces, ink text and the dark
pill button, with the oxblood of the owner's logo as the one accent, an editorial serif with a true
italic for headings and a neutral grotesque for text; lots of air and large photos. The home page
follows the Aveon reference: a quiet rail with the introduction and the brand facts beside one large
studio photo carrying the headline. Two elements are borrowed from the other references: numbered
steps between hairlines (Runner) and a full-width oxblood strip to Direct (Bugonia).

## 2. Goals

- Every page in both languages (home, catalog, category, product, both 404s, header and footer) reads
  as one warm, editorial brand, recognisably the same as the Instagram profile.
- The terracotta #8C1F02 and the cream #FFF4C5 are gone from the code.
- No regression of the first-screen, CLS, accessibility or LCP budgets of visual-identity and
  catalog-browsing.

Non-goals: real photos (the owner supplies them; this step only makes the demo plates warmer), the
owner's outlined wordmark (visual-identity T12, still pending), a CMS field for the hero photo.

## 5. Acceptance criteria

- **AC-01 Palette.** Brand palette: linen #EFE7DC (page), sand #D9C7B0 (surfaces, photo plates),
  oxblood #6B1E1A (accent), ink #2A1F18 (text, dark button). Components use role tokens only;
  every colour pair in use clears 4.5:1 (text) or 3:1 (outlines, the button against the page)
  — `src/lib/brand-tokens.test.ts`. No terracotta, cream or cognac remains in `globals.css`.
- **AC-02 Typefaces.** Headings: Playfair Display 500 with Playfair Display Italic 400 for the
  accent lines; text: Inter 400–600. Self-hosted Latin + Cyrillic subsets through
  `next/font/local`, no third-party font host; the italic is a 3.5 KB headline subset of just the
  italic lines' glyphs, not preloaded (ADR-0005 amendment: the home LCP) — `src/lib/brand-fonts.test.ts`, `e2e/first-screen.spec.ts`.
- **AC-03 Frame.** A light 64 px header on the linen page with the brand name in the serif and a
  hairline below, on one line from 375 px; an ink footer with linen text.
- **AC-04 Home.** A rail (eyebrow, the lead line in the serif, the second intro line, the dark pill
  «Каталог →», the brand facts in bracketed labels: material, services, delivery, Instagram) beside
  a large photo with a meta line and the two-line headline «Один виріб. / *Одна пара рук.*» (the
  second line italic). Photo first on phones, where the meta line is left out. Then the category tiles, «Як замовити» in three
  numbered steps, the oxblood Direct strip, the selection and «Увесь каталог →». The hero photo is
  the priority photo; everything below loads lazily.
- **AC-05 Listings and product page.** Portrait 4:5 photos on sand plates, names in the serif, the
  availability label on the photo's corner; the product title in the ink serif, the price in the
  oxblood serif; the Direct handoff on a sand block with the ink pill button. The first-screen
  rules of visual-identity AC-02 still hold (logo, whole main photo, name and price above the fold
  at 375×667).
- **AC-06 404s.** A large oxblood «404» (roman serif, preloaded) over the heading in the serif;
  the locale 404 adds a pill back home; the site-wide 404 keeps both languages, the English line in
  the italic, and both home links in the footer.
- **AC-07 Demo photos.** The demo photos are studio-like renders in the new palette (warm sweep,
  soft shadow, burnished edges, stitching) at the same paths and sizes. The home hero
  `public/images/brand/demo-hero.jpg` (2000×1116: the studio shot of a tote and wallet on slate, the bag
  in the right half, cropped to it on phones; swapped in for the workshop photo on 2026-12-05) and the brand/Open Graph photo `public/images/brand/demo-brand.jpg` are stock studio
  photos chosen by the developer on 2026-12-05 — not the owner's products; they are replaced by
  her own photos before launch (§8).

## 6. Non-functional requirements

- Fonts + inline logo of the product page ≤ 150 KB (`npm run check:brand-budget`).
- LCP ≤ 2.9 s on the home, product and listing pages (measured locally 2026-12-05, Lighthouse
  mobile: home 2.75–2.77 s, catalog 2.61–2.69 s, category 2.62–2.68 s, product 2.60–2.69 s,
  404 0.76 s), ≤ 2.5 s on 404, CLS ≤ 0.1, accessibility ≥ 0.95
  (`lighthouserc.json`, CI).

## 8. Open questions

| # | Question | Owner |
|---|---|---|
| 1 | Real photos: which 1–3 shots carry the home hero (from the owner's Instagram, with her consent)? | business owner |
| 2 | Should the hero photo become an owner-editable field in `content/site.json` and `/admin`? | developer |
