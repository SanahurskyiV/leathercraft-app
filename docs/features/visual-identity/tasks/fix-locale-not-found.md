---
id: T18
title: "Align AC-05 with ux-flows and test the per-language not-found view inside the frame"
layer: "tests"
deps: []
blocks: []
acs: ["AC-05"]
files_hint: ["docs/features/visual-identity/spec.md","src/app/[locale]/not-found.tsx","src/components/site-frame.test.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F5"
status: "done"
step: "COMMIT"
---

# T18 — Align AC-05 with ux-flows and test the per-language not-found view inside the frame

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F5 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

AC-05 says both not-found views are bilingual; ux-flows SCR-03 and the code keep the per-language view in one language, and the static export never emits it. Align AC-05, note the reachability, and add a render test of `[locale]/not-found.tsx`.

## Acceptance criteria

- AC-05 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] AC-05 says the per-language view keeps the frame within one language and notes the static export does not reach it; a render test covers [locale]/not-found.tsx
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
