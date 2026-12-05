---
id: T20
title: "Catch named colours and arbitrary colour properties in the raw-value guard"
layer: "tests"
deps: []
blocks: []
acs: ["AC-08"]
files_hint: ["src/lib/brand-tokens.test.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F7"
status: "done"
step: "COMMIT"
---

# T20 — Catch named colours and arbitrary colour properties in the raw-value guard

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F7 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

The raw-colour guard misses `text-[red]`, `bg-[tomato]`, `border-[navy]` and `[color:red]`. Widen the pattern and add the samples to its self-check.

## Acceptance criteria

- AC-08 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] the guard's self-check flags text-[red], bg-[tomato], border-[navy] and [color:red]; src/ stays clean
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
