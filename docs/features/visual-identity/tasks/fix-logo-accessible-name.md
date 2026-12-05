---
id: T14
title: "Pin the logo by its accessible name, re-date spec §8 OQ 1 and record AC-01–03 as partial"
layer: "tests"
deps: []
blocks: []
acs: ["AC-01","AC-02","AC-03"]
files_hint: ["e2e/site-frame.spec.ts","e2e/first-screen.spec.ts","docs/features/visual-identity/spec.md","docs/features/visual-identity/tasks.json","docs/features/visual-identity/tasks/owner-wordmark.md"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F1"
status: "done"
step: "COMMIT"
---

# T14 — Pin the logo by its accessible name, re-date spec §8 OQ 1 and record AC-01–03 as partial

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F1 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

The header logo is still the text fallback (`src/components/brand-logo.tsx:9`), and the e2e checks read its text, so they would fail the moment the SVG (named only by `aria-label`) lands. Assert the logo link's accessible name instead, re-date spec §8 OQ 1, mark AC-01–03 partial on the done tasks and extend T12's DoD with a `header svg[data-wordmark]` assertion.

## Acceptance criteria

- AC-01 — [spec.md §5](../spec.md)
- AC-02 — [spec.md §5](../spec.md)
- AC-03 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] e2e asserts the logo link's accessible name instead of its text; spec §8 OQ 1 has an owner and a real due date; tasks.json marks AC-01–03 partial; T12's DoD asserts `header svg[data-wordmark]`
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
