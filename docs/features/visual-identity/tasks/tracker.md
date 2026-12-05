# Tracker — visual-identity

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | Brand palette and role tokens, contrast + raw-value tests | ui | developer | M | — | done | COMMIT |
| T2 | Self-host the brand fonts with a font-file check | ui | developer | M | T1, T3 | done | COMMIT |
| T3 | Fonts-plus-logo budget check | tests | developer | S | — | done | COMMIT |
| T4 | BrandLogo with text fallback | ui | developer | S | T1 | done | COMMIT |
| T5 | Site namespace, SiteHeader, SiteFooter | ui | developer | M | T1, T4 | done | COMMIT |
| T6 | Frame and fonts in the locale layout | wiring | developer | S | T2, T5 | done | COMMIT |
| T7 | Frame in the site-wide 404 | wiring | developer | S | T2, T5 | done | COMMIT |
| T8 | Product page and primitives restyle | ui | developer | M | T1 | done | COMMIT |
| T9 | e2e: frame everywhere, single handle, both 404s | tests | developer | S | T6, T7 | done | COMMIT |
| T10 | e2e: first screen, delayed fonts, long names | tests | developer | M | T6, T8 | done | COMMIT |
| T11 | Lighthouse per-URL budgets + brand budget in CI | wiring | developer | S | T3, T7 | done | COMMIT |
| T12 | The owner's outlined wordmark (waits for spec §8 OQ 1) | ui | developer (asks the business owner) | S | T4 | blocked | external — waits for the owner's outlined SVG wordmark (spec §8 OQ 1) |
| T13 | Design canon update | docs | developer | S | T1, T5 | done | COMMIT |
| T14 | Logo by accessible name, OQ 1 re-dated, AC-01–03 partial (review F1) | tests | developer | S | — | done | COMMIT |
| T15 | One product-page LCP budget, fonts without preload (review F2) | wiring | developer | S | — | done | COMMIT |
| T16 | Latin-1 in the font subsets + content glyph check (review F3) | ui | developer | S | — | done | COMMIT |
| T17 | Bilingual title on the site-wide 404 (review F4) | ui | developer | S | — | done | COMMIT |
| T18 | AC-05 per-language view aligned + render test (review F5) | tests | developer | S | — | done | COMMIT |
| T19 | Footer content in the every-page e2e (review F6) | tests | developer | S | — | done | COMMIT |
| T20 | Named colours in the raw-value guard (review F7) | tests | developer | S | — | done | COMMIT |
| T21 | No fixed sleeps in the delayed-fonts e2e (review F8) | tests | developer | S | — | done | COMMIT |
| T22 | Instagram URLs built in one place (review F9) | ui | developer | S | — | done | COMMIT |
| T23 | Unused Latin-1 glyphs in on-demand font files (re-review N1) | ui | developer | S | T16 | done | COMMIT |
| T24 | Brand faces checked by exact family name in e2e (re-review N2) | tests | developer | S | T21 | done | COMMIT |
| T25 | Colour-variable shorthand and ring-offset in the colour guard (re-review N3) | tests | developer | S | T20 | done | COMMIT |

**Total:** 25 tasks (T14–T22: fixes from review-2026-12-05; T23–T25: from review-2026-12-05-2), ~10.5 person-days (S ≈ ½ day, M ≈ 1 day).
