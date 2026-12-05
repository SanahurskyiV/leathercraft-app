# Tracker — catalog-browsing

> Status of every task in the epic. `implement` updates **Status** and **Step** after every
> subagent it runs (and commits them with the task), so this table shows where the run is right now.
> Status: `todo` · `in_progress` · `blocked` · `review` · `done`.
> Step: `SELECT` · `RED` · `GREEN` · `REFACTOR` · `GATE` · `REVIEW` · `COMMIT` (`—` before the task starts).
> A `blocked` row carries its reason in Step, e.g. `GATE — lint red after 3 retries`.

| # | Task | Layer | Owner | Estimate | Blocked by | Status | Step |
|---|---|---|---|---|---|---|---|
| T1 | Add dateAdded and the category photo to the content schema, CMS config and demo content | domain | developer | M | — | done | COMMIT |
| T2 | Implement the pure listing order and published-category functions in the content layer | domain | developer | M | T1 | done | COMMIT |
| T3 | Stop the publication on a future date added and on a category photo outside its folder | domain | developer | S | T1 | done | COMMIT |
| T4 | Expose localized listings, published categories with their photo, and the home selection | app | developer | M | T2 | done | COMMIT |
| T5 | Extend the git address guard to freeze category addresses at first publication | infra | developer | L | T2 | done | COMMIT |
| T6 | Prune unpublished category photos from the build output and cache category photos briefly | infra | developer | S | T2 | done | COMMIT |
| T7 | Build the product card and the listing grid with first-row eager photos | ui | developer | M | — | done | COMMIT |
| T8 | Build the listing share-preview metadata and add the fixed brand photo | app | developer | S | T4 | done | COMMIT |
| T9 | Add the catalog page route with the category row, empty-catalog note and header link | ui | developer | M | T4, T7, T8 | done | COMMIT |
| T10 | Add the category page route generated only for published categories | ui | developer | M | T9 | done | COMMIT |
| T11 | Rewrite the home page with the introduction, category tiles, selection and catalog link | ui | developer | M | T9 | done | COMMIT |
| T12 | Turn the product page's category name into a link to its category page | ui | developer | S | T9 | done | COMMIT |
| T13 | Generate the 200-product listing fixture and read the content root from CONTENT_DIR | tests | developer | M | T4 | done | COMMIT |
| T14 | Cover the listing pages end to end on the built site | tests | developer | M | T10, T11, T12 | done | COMMIT |
| T15 | Prove on the build that hidden items leave no trace and previews use the right photo | tests | developer | S | T6, T10, T11 | done | COMMIT |
| T16 | Add listing pages to Lighthouse, the 200-product budgets job and the freshness check | wiring | developer | M | T13, T14, T15 | done | COMMIT |
| T17 | Record the catalog routes, category photos and fixture in CLAUDE.md and the architecture map | docs | developer | S | T16 | done | COMMIT |

**Total:** 17 tasks, ~14 person-days.
