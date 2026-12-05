---
id: T15
title: "Measure the product-page LCP without font preloads and settle one LCP budget across both specs"
layer: "wiring"
deps: []
blocks: []
acs: ["AC-04"]
files_hint: ["src/app/fonts.ts","lighthouserc.json","docs/features/visual-identity/spec.md","docs/features/product-page/spec.md","docs/features/product-page/test-plan.md","docs/features/product-page/sad.md","docs/features/visual-identity/tasks/_epic.md","docs/features/visual-identity/tasks/ci-lighthouse-budgets.md"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F2"
status: "done"
step: "COMMIT"
---

# T15 — Measure the product-page LCP without font preloads and settle one LCP budget across both specs

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F2 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

`lighthouserc.json` asserts 2.7 s on the product page while product-page spec §6 still says ≤ 2.5 s; local runs sit at 2596–2613 ms. Try `preload: false` on Montserrat (then both faces), keeping `display: swap`. If LCP ≤ 2.5 s and CLS ≤ 0.1 → revert to 2500 everywhere; else keep 2.7 s and amend product-page spec/test-plan/SAD with a cross-reference.

## Acceptance criteria

- AC-04 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] Lighthouse measured with preload off; lighthouserc.json, visual-identity spec §6 and product-page spec/test-plan/SAD state the same product-page LCP budget; stale task/epic figures fixed
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
