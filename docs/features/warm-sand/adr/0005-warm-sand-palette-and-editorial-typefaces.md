---
status: Accepted
owner: "developer (Architect)"
reviewers: ["business owner"]
updated_at: "2026-12-05"
feature_size: "S"
ticket: "warm-sand — redesign of visual-identity"
---

# 0005 — Warm-sand palette with an oxblood accent, Playfair Display + Inter

- **Status:** Accepted (amends visual-identity ADR-0001 and ADR-0003; their mechanisms stand)
- **Date:** 2026-12-05
- **Deciders:** business owner (direction B, the Aveon layout, oxblood), developer (typefaces)

## Context

The owner rejected the shipped terracotta/cream look and chose direction B «Warm sand» (linen,
sand, cognac, ink), then, after reviewing three home-page references, the Aveon layout with the
oxblood of the logo instead of cognac. Visual-identity ADR-0003 fixed the mechanism — brand palette
tokens, role tokens that components use, Tailwind's default palette reset — and ADR-0001 fixed
self-hosted subsets through `next/font/local`. The heading face needs a true italic for the hero's
second line; Cormorant Garamond was shipped at 600 roman only.

## Decision

1. **Palette:** linen #EFE7DC, sand #D9C7B0, oxblood #6B1E1A, ink #2A1F18, plus helper shades
   ink-soft (hover), ink-muted (secondary text), oxblood-dark (hover), line (outlines). Roles:
   background linen; foreground and primary ink (the dark pill, the footer); primary-foreground
   linen; accent oxblood with linen on it; highlight and muted sand; divider sand (decorative
   hairlines, no contrast duty); border line (≥ 3:1). Oxblood is 9.4:1 on linen, so unlike cognac
   (4.43:1) it serves text-size accents too and needs no second accent shade.
2. **Headings: Playfair Display** (500 roman, 400 italic), **text: Inter** (variable 400–600, opsz
   pinned to 14). Alternatives: Cormorant Garamond with its italic — finer and more literary, but
   thin and low in x-height at card and price sizes on a tinted page, and the shipped weight would
   need a second file anyway; Playfair matches the approved mock-up and holds up from 18 px to the
   hero. Inter is the neutral grotesque the brief asks for (Montserrat is geometric) with full
   Cyrillic and ₴. Playfair Display has a Reserved Font Name, so the subset files are renamed
   "Pundyk Display" inside (OFL §3); next/font families are named after the constants.
3. **Weights by measurement:** preloaded main files 22.3 KB (Playfair 500) + 24.1 KB (Inter) =
   46.4 KB, vs 44.0 KB before. The italic is a headline subset of only the glyphs of the three
   italic lines (Home.headingAccent in both languages, the English «Page not found»): 3.5 KB,
   not preloaded. Amendment 2026-12-05: the full Latin + Cyrillic italic (21.1 KB) pushed the
   home page's simulated mobile LCP to 2.99–3.0 s (Lighthouse, 3 runs); with the headline subset
   it is 2.75–2.77 s. `brand-fonts.test.ts` fails if an italic message gets a glyph the subset
   lacks or a new component starts using the italic. Latin-1 files stay on-demand
   unicode-range faces for the roman and the text face.
4. **Playfair has no ₴:** only the text face must carry it (`brand-fonts.test.ts`); prices are
   written «грн», and the content-coverage test fails if ₴ ever reaches the content.

## Consequences

- Every test that pinned terracotta or Cormorant/Montserrat is rewritten to the new roles and faces.
- The 404 numeral uses the roman serif (preloaded), not the italic, so the 404 LCP budget (2.5 s)
  never waits for a non-preloaded face.
- Figma is no longer the design tool: the design is made in code (`docs/design-system.md`,
  `tool: code-only`).
