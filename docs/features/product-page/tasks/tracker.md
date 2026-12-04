# Tracker — product-page

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | Extend the content schema: hidden flag, product details, site settings, CMS and demo content | domain | developer | M | — | done | COMMIT |
| T2 | Turn publication-rule violations into plain-Ukrainian reasons per product and field | domain | developer | M | T1 | done | COMMIT |
| T3 | Guard page addresses against reuse and renames using git history | infra | developer | M | T1 | done | COMMIT |
| T4 | Run the publication gate before every build and write reasons to the CI job summary | app | developer | S | T2, T3 | done | COMMIT |
| T5 | Compose the ready Direct message per availability, embossing and locale | domain | developer | S | T1 | done | COMMIT |
| T6 | Build the product page route and its server component for every availability state | ui | developer | L | T1 | done | COMMIT |
| T7 | Build the Direct handoff island: copy button, Direct link and visible message | ui | developer | M | T5, T6 | done | COMMIT |
| T8 | Set product page title, description, canonical and share preview card | ui | developer | S | T6 | done | COMMIT |
| T9 | Revalidate HTML on every request and stamp each page with the build's commit id | wiring | developer | S | — | done | COMMIT |
| T10 | Extend CI with full-history checkout, the publication gate and Lighthouse budgets | wiring | developer | M | T4, T6 | done | COMMIT |
| T11 | Poll the live product page after deploy and record commit-to-live latency | wiring | developer | S | T9 | done | COMMIT |
| T12 | Cover the product page states, hidden-product 404 and handoff in Playwright e2e | tests | developer | M | T7, T8, T9 | done | COMMIT |

**Total:** 12 tasks, ~9.5 person-days (S = ½ day, M/L = 1 day).
