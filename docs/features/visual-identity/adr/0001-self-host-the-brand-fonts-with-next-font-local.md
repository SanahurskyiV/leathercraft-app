---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
ticket: "roadmap step — visual-identity"
---

# 0001 — Self-host the brand fonts with next/font/local

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

Headings use Cormorant Garamond semibold (600) and body text uses Montserrat at 400, 500 and 300, Latin and Cyrillic only (spec §1 decisions). Every page loads them, so how they reach the browser decides the page-speed budget, layout stability on a slow connection and whether a third party is contacted. Cormorant Garamond shows old-style figures by default. The full-height figures the spec requires (AC-06) come from its OpenType `lnum` feature, which must survive in whatever files are shipped.

## Decision drivers

- Spec §6: fonts plus the logo ≤ 150 KB in the first view; CLS ≤ 0.1 when fonts arrive; LCP ≤ 2.5 s on mobile (product page raised to 2.9 s on 2026-12-05 after measuring the fonts' cost, spec §6).
- Spec §6.1: opening a page contacts no third-party font host.
- Spec AC-04: text readable at once in a fallback sized to match, always replaced by the brand typefaces.
- Spec AC-06 / AC-07: full-height figures; every Ukrainian letter (ї, є, ґ, apostrophe) in the brand typeface.
- §2: static export, $0 running cost, no paid licence (both typefaces are SIL OFL).

## Considered options

1. **Committed woff2 files through next/font/local** — subset Latin + Cyrillic files with `lnum` kept, plus the OFL licence text, in the repo; Next hashes them under `/_next/static/media/`, preloads them and generates a metric-matched fallback.
2. **next/font/google at build time** — Next downloads the fonts from Google Fonts on every build and self-hosts the output; no visitor contacts Google.
3. **Fontsource npm packages with hand-written @font-face** — versioned by `package-lock`, offline builds, but no automatic fallback metrics or preload.

## Decision outcome

**Chosen:** Option 1. It is the only option that meets every driver without depending on a third party at build time or on hand-tuned metrics. The files are under our control, so the `lnum` feature and the Cyrillic glyphs can be checked once and cannot change without a commit, and the size of what ships is visible in git against the 150 KB budget. The `font-display: swap` behaviour and the size-adjusted fallback from next/font give AC-04 and the CLS budget by construction.

## Consequences

**Positive**
- No request to any font host, at build time or at page view.
- Hashed file names fall under the existing one-year immutable rule for `/_next/static/*` in `public/_headers`; no hosting change.
- Fallback metrics (`adjustFontFallback`) and preload come from next/font, not hand-tuning.

**Negative**
- The font files have to be prepared once (subset, keep `lnum`, Latin + Cyrillic) and updated by hand if the upstream fonts change.
- Addendum (re-review 2026-12-05 N1): each typeface ships as two files: the main subset, preloaded, and the rest of the Latin-1 Supplement as a second next/font face with a `unicode-range` and no preload, so only a page that uses é, ü, ½ or ® downloads it. `src/lib/brand-fonts.test.ts` checks that the two files split the range exactly and together cover every character in the content.
- About 100–150 KB of binary files in git.
- The weight split (one variable file vs static weights per family) is chosen at implement by measured size against the 150 KB budget, so the budget check must exist before the files are picked.

**Neutral**
- Switching to option 2 later is a one-file change in the font module; the tokens (`--font-serif`, `--font-sans`) do not change.

## Links

- Spec: [[../spec.md]] §1, §6, §6.1, AC-04, AC-06, AC-07
- SAD: [[../sad.md]] §4, §8, §10 QG-1, QG-2
- Related ADR: [[0003-separate-brand-palette-and-role-tokens-and-reset-the-default-palette]] (the typeface tokens)
