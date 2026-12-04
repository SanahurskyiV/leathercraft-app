---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
ticket: "roadmap step 2 — product-page"
---

# 0004 — Copy the ready message and open the ig.me Direct link with a visible fallback

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

The Direct handoff must take the visitor into the brand's Instagram Direct with the product named (spec AC-02). A visitor who can't use Direct must still leave with the message and the brand's name (AC-12). A fact-check of Meta's documentation, retrieved 2026-12-04, found the following:
- `ig.me/m/<username>` opens a Direct thread in the Instagram app.
- ig.me links are "currently not supported on Instagram Web".
- The only documented parameter is `ref`, which is not shown to the user. No text pre-fill is documented.
- Clipboard writes inside Instagram's in-app browser are unverified.

## Decision drivers

- Spec AC-02 and AC-12, and spec §8 Q2.
- Instagram's documented behaviour (above). Undocumented behaviour must not be relied on.
- Quality goal 3: the handoff must not need heavy client code.

## Considered options

1. **Two visible controls side by side: a «Copy message» button that copies the ready message and keeps the visitor on the page, and a «Write in Direct» link to `ig.me/m/<handle>` that also tries to copy the message in the same tap. The message is always shown as selectable text beside the brand's profile name. On desktop the link goes to the profile.**
2. **Rely on an undocumented `?text=` pre-fill on the Direct link.** Some guides claim it works on some app versions. It is not documented, so it may fail silently.
3. **Open the brand's profile instead of Direct.** Works everywhere, but adds a step and loses the direct path to the conversation.

## Decision outcome

**Chosen:** Option 1. It uses only documented behaviour. A visitor who can't use Direct copies the message in one action with the button, without leaving the page, which is AC-12. Where the clipboard write is refused (possibly inside Instagram's in-app browser, unverified), the visitor selects the visible text by hand instead. That is a known gap in AC-12's «one action», tracked in sad.md §11 and checked on real phones.

## Consequences

**Positive**
- Works on phone with the app. Without the app or on desktop, the copy button plus the profile name satisfies AC-12 without leaving the page.
- Tiny client island: one button and one link with tap handlers. Everything else is prebuilt.

**Negative**
- The visitor has to paste the message in Direct. That is one more action than a true pre-fill.
- A phone visitor without the app who taps the Direct link lands on Instagram's web page, where Direct doesn't open. The button beside it is the path for them, so the labels must make the difference clear.
- If the clipboard is refused, «one action» degrades to manual selection.
- Device behaviour (no app, in-app browser, clipboard) must be tested on real phones before launch (sad.md §11).

**Neutral**
- If Instagram documents pre-fill later, the link can add it without changing the page.

## Links

- Spec: [[../spec.md]] AC-02, AC-12, §8 Q2
- SAD: [[../sad.md]] §4 E, §6, §11
- Related ADR: —
