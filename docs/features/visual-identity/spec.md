---
status: Draft
owner: "developer"
reviewers: ["Tech Lead", "Security Lead"]
updated_at: "2026-12-04"
feature_size: "S"
---

# Spec — visual-identity

> **Glossary:** [CONTEXT](../../../CONTEXT.md)
> **Reference module / docs / channels used:** the business owner's brand assets shared in the session on 2026-12-04 (logo variants, gift certificate, the palette card #8C1F02 / #FFF4C5 / #FFFFFF); [`docs/design-system.md`](../../design-system.md); [`docs/idea-brief.md`](../../idea-brief.md) §3, §7; [`product-page/spec.md`](../product-page/spec.md) §6.

## 1. Context

The site works but looks like a placeholder: system fonts, neutral colours, no logo, no header or
footer. A visitor who arrives from Instagram, where the brand is terracotta leather with a cream
serif wordmark, lands on a page that does not look like the same brand. A search visitor sees a
page with nothing that says "a leather workshop". The business owner is meant to look at this
prototype and decide whether to keep the catalog up herself (idea brief §7), and a prototype that
looks unfinished weakens that conversation.

Why now: the roadmap was re-ordered on 2026-12-04 so that every page type is built before the
deploy, and the look comes first, so the catalog, delivery and English pages are built once in the
final style instead of being restyled later. The business owner lives with the developer and can
review the look at any time, locally.

The committed approach is to apply the identity the brand already uses rather than invent one.
The palette is the owner's own (terracotta, cream, white). The logo is the owner's wordmark, used
as an image. Headings use a free typeface close to the logo's classic serif, and body text uses the
light geometric sans from the brand's gift certificate. Calligraphy stays a decorative image. The
look is designed for phones and desktops equally (design canon).

- Decision: the logo's typeface (a commercial font licensed only inside the owner's design tool)
  is not embedded on the site; a free classic serif with Cyrillic stands in for headings, and the
  wordmark itself is shown as the owner's exported image — rationale: no licence cost, the same
  wordmark where it matters most.
- Decision: the heading typeface is Cormorant Garamond, chosen by the developer from a side-by-side
  comparison with two alternatives on 2026-12-04; numbers use full-height figures so amounts stay
  unambiguous. Body text uses Montserrat, the sans from the brand's gift certificate.

## 2. Goals

- A social follower recognises the brand they know from Instagram the moment a page opens.
- A search visitor understands from the first screen that this is a handmade leather workshop.
- The business owner looks at the prototype and accepts the look as her brand.
- Every later page type (catalog, delivery, English) inherits the look with no restyling.

## 3. Non-goals

- A new brand identity, logo redesign or new palette — the owner's existing identity is applied as it is.
- Catalog, category and delivery pages — they are roadmap steps 3 and 4; this step only gives them the header, footer and tokens they will use.
- The language switcher — it belongs to the English version (roadmap step 5); the header keeps a place for it.
- A dark theme — the brand has one light look; a second theme doubles the review work for no visitor need.

## 4. User stories

### US-01: Recognise the brand from Instagram

**As a** social follower
**I want** the page I open from a shared link to look like the brand I follow
**So that** I trust it is the same workshop and carry on to buy

### US-02: See a leather workshop at first glance

**As a** search visitor
**I want** the first screen to show the brand, the product and its price clearly
**So that** I understand within seconds that this is a handmade leather workshop

### US-03: Read product details comfortably

**As a** visitor
**I want** names, prices, sizes and descriptions to be easy to read on a phone and on a computer
**So that** I never misread a price or a size

### US-04: Find the brand from any page

**As a** visitor
**I want** a header and footer on every page with the logo, the brand's Instagram and the delivery note
**So that** I can always reach the brand and know where it delivers

### US-05: Wrong links stay on-brand

**As a** business owner
**I want** a hidden or missing page to show the branded "page not found" view and nothing else
**So that** a wrong or old link still feels like my brand and never reveals a withheld product

### US-06: Build later pages in the same look

**As a** developer
**I want** every new page to get the header, footer, colours and fonts without restyling
**So that** the catalog, delivery and English pages arrive already on-brand

## 5. Acceptance criteria

### AC-01 (US-01) — happy path

**Given** a social follower opens a shared link to a published product on a phone
**When** the page appears
**Then** the follower sees the brand's logo at the top, the terracotta, cream and white palette, headings in the heading typeface, and the product as before

### AC-02 (US-02) — happy path

**Given** a search visitor opens a published in-stock product on a phone or a computer
**When** the first screen appears, before any scrolling
**Then** the visitor sees the logo, the main photo, the product name and its price, and the header fits on one line with no sideways scrolling

### AC-03 (US-04) — happy path

**Given** a visitor is on any page of the site
**When** the visitor looks at the header and the footer
**Then** the header shows the logo, which leads to the home page, and a link to the brand's Instagram profile; the footer shows the brand name, the same Instagram profile and the delivery note already used on product pages, and neither links to a page that does not exist yet

### AC-04 (US-03) — error

**Given** the brand's fonts or the logo image fail to load or load slowly
**When** a visitor opens a product page
**Then** the text is readable at once in a fallback typeface, the brand name appears as text where the logo would be, and nothing on the page jumps or overlaps when the brand fonts arrive later

### AC-05 (US-05) — authorization

**Given** the business owner has hidden a product, or a visitor types an address that does not exist
**When** any visitor opens that address
**Then** the visitor sees the "page not found" view in the brand look — the logo, the palette, the typefaces and a way back to the home page in both languages, with the brand's Instagram profile and the delivery note in both languages at the foot — and nothing names or hints at the hidden product

### AC-06 (US-03) — domain invariant

**Given** any text on any page, including prices, dimensions, lead times, labels, buttons and the outline of the copy button
**When** it is shown over a brand colour
**Then** it stays readable: text keeps a contrast of at least 4.5 to 1 against its background (3 to 1 for large headings and for the outlines of buttons and labels), and every number is shown with full-height figures, so «1 800 грн» or «11 × 9 см» can never be misread

### AC-07 (US-03) — cross-context

**Given** the catalog holds products with long names in either language and Ukrainian letters such as ї, є, ґ and the apostrophe
**When** any page shows them in the brand typefaces
**Then** every letter appears in the same typeface with no missing or substituted glyphs, long names wrap within the layout, and the Instagram profile shown in the header, footer and Direct handoff is always the single one set in the site settings

### AC-08 (US-06) — happy path

**Given** the developer adds a new page to the site
**When** the new page is published
**Then** it shows the same header, footer, palette and typefaces as the product page without any styling written for that page alone

## 6. Non-functional requirements

| Aspect | Target | Measurement |
|---|---|---|
| Largest Contentful Paint, mobile | ≤ 2.5 s (unchanged) | Lighthouse mobile in CI on the product page and the "page not found" view |
| First-view page weight including fonts and logo | ≤ 500 KB (unchanged) | Lighthouse transfer-size audit in CI on the same two pages |
| Fonts and logo share of the first view | ≤ 150 KB | Lighthouse transfer-size audit, font and image rows |
| Layout shift when fonts arrive | CLS ≤ 0.1 | Lighthouse in CI |
| Accessibility | Lighthouse score ≥ 95; text contrast ≥ 4.5:1, large text and non-text outlines ≥ 3:1 | Lighthouse + a contrast check of every token pair in unit tests |
| Phone layout | no sideways scroll at 375 px; header on one line | e2e at the 375 px viewport |

## 6.1 Security / privacy

- **Data classification:** public — brand colours, typefaces and the logo are meant to be seen.
- **Personal data touched:** none.
- **Copy on the "page not found" view:** the view a hidden or unknown address reaches is the site-wide one, which cannot know the visitor's language; it stays under the existing bilingual exception to the message-file rule and repeats the delivery note word for word in both languages, including «no international shipping».
- **AuthZ/AuthN impact:** none added. The "page not found" view keeps the existing rule that a hidden product leaves no trace (product-page AC-05).
- **Abuse cases:**
  - Impersonation through a wrong profile: the brand's gift certificate spells the Instagram profile without the underscore, while the real account is `pundyk_leathercraft` (confirmed by the developer on 2026-12-04). The site shows exactly one profile, from the site settings, so a misspelt copy can never send buyers to a stranger's account.
  - Visitor tracking through third-party font hosts: the brand typefaces are served by the site itself, so opening a page contacts no third party.
  - Licence misuse: the logo's commercial typeface is never embedded; only the owner's exported logo image is shown.
- **Security review:** N/A — no new data, no new permission boundary, public static styling.

## 7. Metrics / KPIs

- **Owner acceptance of the look** — baseline: not shown, target: the business owner accepts the restyled product page and "page not found" view as her brand at the first review, or her changes are applied within one more review.
- **Accessibility score** — baseline: product page ≥ 95, target: ≥ 95 on every budgeted page after the restyle.
- **Restyling needed by later steps** — baseline: n/a, target: zero page-specific colour or font overrides in roadmap steps 3, 4 and 5.

## 8. Open questions

- [ ] Will the business owner export the logo (wordmark "PUNDYK" + "leathercraft") as a transparent image in cream and terracotta? Default now: none — AC-01, AC-02 and AC-03 cannot pass without the files, so this blocks `sdd:implement`; the brand name in the heading typeface is only the AC-04 fallback. — owner: developer (asks the business owner), due: before `sdd:implement visual-identity`
- [ ] Should the gift certificate's Instagram spelling be corrected in the next print run? Default now: the site uses `pundyk_leathercraft` only. — owner: developer (tells the business owner), due: before the real launch (roadmap step 10)
