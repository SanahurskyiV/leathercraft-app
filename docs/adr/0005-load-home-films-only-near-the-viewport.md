---
status: Accepted
owner: "project developer"
reviewers: []
updated_at: "2026-12-11"
feature_size: "S"
ticket: ""
---

# 0005 — Load the home page films only near the viewport, with a small client component

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** project developer, with the user's OK (2026-12-11)

## Context

The home page has a row of four short workshop films below the selection, muted and looping, as in
the reference shop (poelle). A `<video autoplay>` ignores `preload="none"`, so the browser fetched
all four films (about 695 KB) as soon as the page opened, far below the first screen. The home page
then weighed about 1 060 KB against the 512 KB `total-byte-weight` budget that fails CI
(`lighthouserc.json`), and "How to work" says large media load only when the visitor asks for them.
There is no native lazy loading for `<video>` that works in every browser our visitors use (Safari
on iPhone above all).

The architecture map allows client components only for small interactivity (language switcher,
image gallery). Loading media on scroll is not interactivity, so this needs a decision.

## Decision drivers

- The first screen weighs the same with the films as without them (budget, Instagram visitors on phones).
- The films still start by themselves and loop, as in the reference shop.
- The least JavaScript possible, and no new dependency.

## Considered options

1. **A small client component per film.** It renders the `<video>` without a source. An
   `IntersectionObserver` sets the source and plays the film when it comes near the viewport, and
   pauses it when it leaves.
2. **No autoplay.** A film plays only when it is tapped. No JavaScript, but no looping motion as in
   the reference shop.
3. **Lighter files.** Even heavily compressed, four films do not fit the ~150 KB the home page has
   left under its budget.

## Decision outcome

**Chosen:** option 1. It is the only option that keeps the motion and the budget. The component
(`src/features/catalog/components/looping-video.tsx`) has a few lines of code, no state and no
dependency. The poster photo under each film is server-rendered as before. Without JavaScript, or
with reduced motion (the video is hidden by CSS and never comes into view), the visitor sees the
poster and nothing is downloaded.

## Consequences

**Positive**
- The home page's first load carries no video. A film is downloaded only when the visitor scrolls
  to it, and it pauses off-screen (battery, data).

**Negative**
- One more client island on the home page (well under 1 KB).

**Neutral**
- Client components are now allowed for small interactivity and for loading media on demand.
  The architecture map says so.

## Addendum (2026-12-12): the product photo strip

On phones the product photos became one strip that scrolls sideways (owner, 2026-12-12). The
browser fetched every photo in it at once: lazy loading counts the whole strip as near the screen.
They took bandwidth from the main photo, and the product page's Lighthouse LCP rose to ~3 050 ms
against its 2 900 ms budget. The same rule applies: only the main photo is in the first load. A
small client component (`src/features/catalog/components/after-load.tsx`) renders the other
photos once the page has loaded, the hydrated page is painted and the browser is idle; until then
each shows its frame in the photo's average colour. Measured locally: LCP 2 690–2 860 ms over six
runs. Without JavaScript only the main photo shows.

The «You may also like» block below the product (owner, 2026-12-13) comes the same way: rendered
inline, its four card photos started with the main photo and put the page at 3090–3200 ms; behind
AfterLoad it measured 2808–2923 ms over six local runs.

## Links

- Architecture map: [[../architecture-map.md]] §Frontend / UI foundation
- Related ADR: [[0001-use-nextjs-static-export-with-typescript]]
