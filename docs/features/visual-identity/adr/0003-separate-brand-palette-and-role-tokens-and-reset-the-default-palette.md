---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
ticket: "roadmap step — visual-identity"
---

# 0003 — Separate brand palette and role tokens, and reset the default palette

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

The brand palette is terracotta #8C1F02, cream #FFF4C5 and white, plus helper shades the site derives for hover and long text (CONTEXT: Brand palette). The colour roles are fixed by the spec: terracotta header and footer, white page, terracotta headings, prices and main buttons, cream for highlighted blocks and for text on terracotta, near-black brown for long text, darker terracotta only for hover (spec §1). Later page types must use these without writing a colour or typeface of their own (AC-08, KPI "restyling needed by later steps"). The current tokens in `src/app/globals.css` are placeholders, and Tailwind's default palette is still on.

## Decision drivers

- Spec AC-08 and the §7 KPI: zero colour values or typefaces outside the shared tokens and building blocks.
- Spec AC-06 and the §6 contrast row: an exact list of colour pairs with 4.5:1 and 3:1 floors, checked by a unit test.
- Design canon: the code tokens are the source of truth; the Figma variables mirror them.
- §2: Tailwind CSS 4 tokens in `@theme`; no CSS-in-JS.

## Considered options

1. **Brand palette and role tokens, default palette reset** — `@theme` holds the palette (named after the brand colours and helper shades) and role tokens that point at it; components use only role tokens; Tailwind's default colours are reset so other colour utilities do not exist; tests catch raw colour and typeface values in `src/` and check every listed pair's contrast from `globals.css`.
2. **Role tokens only, default palette kept** — keep today's token names with brand values; only a code-search test guards against stray colours.

## Decision outcome

**Chosen:** Option 1. Resetting the default palette makes an off-brand colour class fail at build time rather than depend on a search pattern. Role tokens make a colour role a one-line change, and palette names match how the owner and the Figma variables talk about the colours. The contrast test reads the same file the site ships, so a token change cannot pass with a failing pair.

## Consequences

**Positive**
- An off-brand colour class does not exist, so later pages cannot use one by accident.
- One place to change a role (for example, which shade is hover).
- The contrast list in spec §6 is a test over the shipped tokens, not a manual check.

**Negative**
- More tokens than today, and the existing Button and Badge classes have to be moved to role names.
- The guard test needs a small allow-list (`globals.css`, `fonts.ts`, and the inline logo SVG, which colours itself through `currentColor`).

**Neutral**
- Typeface tokens (`--font-serif`, `--font-sans`) follow the same rule and are fed by the font module (ADR-0001).
- Each later page type adds no tokens of its own unless a new role appears, which goes into `globals.css` and the design canon.

## Links

- Spec: [[../spec.md]] §1, §6, AC-06, AC-08, §7
- SAD: [[../sad.md]] §4, §8, §10 QG-3
- Related ADR: [[0001-self-host-the-brand-fonts-with-next-font-local]]
