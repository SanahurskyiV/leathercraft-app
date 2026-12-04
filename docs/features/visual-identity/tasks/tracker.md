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
| T11 | Lighthouse per-URL budgets + brand budget in CI | wiring | developer | S | T3, T7 | blocked | GATE — Lighthouse LCP 2.60 s > 2.5 s on the product page (brand fonts cost ~0.4–0.5 s on simulated slow 4G; needs a decision) |
| T12 | The owner's outlined wordmark (waits for spec §8 OQ 1) | ui | developer (asks the business owner) | S | T4 | blocked | external — waits for the owner's outlined SVG wordmark (spec §8 OQ 1) |
| T13 | Design canon update | docs | developer | S | T1, T5 | done | COMMIT |

**Total:** 13 tasks, ~6 person-days (S ≈ ½ day, M ≈ 1 day).
