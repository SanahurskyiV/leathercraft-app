---
status: approved
feature_size: "M"
updated_at: "2026-12-04"
---

# UX flows — product-page

> User flows for every UI-touching §4 user story, produced by `ux-flows` (after `clarify`, before
> `design`) and read by `design` (evidence for the target-surface + UI-architecture decisions),
> `sequences` (UI-driven flows align on SCR ids), `screens` (details every inventory row) and
> `plan-tests` (the e2e-through-UI paths). **Always markdown + mermaid `flowchart`**, whatever the
> design tool — this artifact is flow-altitude, not visual design.

## Platform decisions

- **Posture:** responsive-both. Phone and desktop are equal targets (owner decision, this stage). `docs/design-system.md` does not exist yet, so there was no posture to inherit.
- **Single-page product view:** everything a visitor needs to decide sits on the product page itself. There are no tabs, steps or dialogs between arriving and the Direct handoff.
- **The handoff leaves the site:** the Direct handoff sends the visitor to Instagram (app or web) in the same action that makes the ready message available. When Instagram cannot take the visitor straight into a conversation, the visitor stays on the product page and is offered the brand's profile name and a one-action copy of the message (spec AC-12). Whether the message can arrive already filled in is spec §8 Q2 and is decided in `design`.
- **Language:** the same flows run on the Ukrainian and English product pages. The language switch is not part of these flows (roadmap step 5).
- **External screens** (search results, Instagram) are flow entry and exit points only. Their behaviour isn't ours to specify.

## Screen inventory

| ID | Screen | Purpose | Entry | Exit |
|---|---|---|---|---|
| SCR-01 | Product page | Shows one product in its current availability (in stock / made to order / sold out) with everything needed to decide, and the Direct handoff | Search result, shared Instagram link, direct address | Instagram Direct (SCR-04), home page, leaving the site |
| SCR-02 | Page not found | Tells the visitor this page doesn't exist and offers a way on, without revealing a hidden product | An address of a hidden or never-published product | Home page |
| SCR-03 | Search result (external) | Where a search visitor sees the product's title and description before opening it | A search engine query | SCR-01 |
| SCR-04 | Instagram Direct (external) | The conversation with the brand where the purchase actually happens | The Direct handoff on SCR-01 | Outside the site |
| SCR-05 | Instagram post, story or bio (external) | Where a social follower meets a shared product link and its preview card | The brand's or someone else's Instagram content | SCR-01 |

## Flows

### Flow: US-01 — Decide from the page alone

```mermaid
flowchart TD
    A[SCR-03 Search result] -->|opens the product| B[SCR-01 Product page]
    B --> C{Availability}
    C -->|in stock| D[SCR-01 price, details, buy via Direct]
    C -->|made to order| E[SCR-01 price, details, lead time, order via Direct]
    C -->|sold out| F[SCR-01 details without price, ask about a similar item]
    D --> G{Optional details filled in?}
    E --> G
    G -->|yes| H[SCR-01 materials, dimensions, colours shown]
    G -->|no| I[SCR-01 empty details left out]
    H --> J{Visitor decides}
    I --> J
    F --> J
    J -->|wants it| K[Direct handoff, see Flow US-02]
    J -->|not now| L[Leaves the site or goes to the home page]
```

A search visitor opens the product from a search result and lands on the product page. What they see depends on the availability:
- **In stock:** the price, the details and the buy action.
- **Made to order:** the same, plus «ready in about N days», and the action reads as an order.
- **Sold out:** the details without a price, and «ask about a similar item» in place of buying.

Materials, dimensions and colours are shown when the owner filled them in. Otherwise those rows are simply absent, with no empty label. From there the visitor either goes to the Direct handoff (Flow US-02) or leaves, to the home page or off the site.

### Flow: US-02 — Buy in Direct with the item named

```mermaid
flowchart TD
    A[SCR-01 Product page] -->|chooses the Direct handoff| B[Ready message prepared: product name, page link, intent by availability]
    B --> C{Can Instagram open a conversation with the brand?}
    C -->|yes| D[SCR-04 Instagram Direct with the brand]
    D --> E{Message already filled in?}
    E -->|yes| F[Visitor sends it]
    E -->|no| G[Visitor pastes the copied message and sends it]
    C -->|no: no app, not signed in, no account| H[SCR-01 brand profile name and copy message]
    H -->|copies the message| I[Visitor writes to the brand later, from any device]
```

The visitor chooses the Direct handoff on the product page. The ready message is prepared in the page's language. It names the product, links to its page and states the intent: buy, order, or ask about a similar item. It also invites the visitor to add initials when name embossing is offered.

If Instagram can open a conversation with the brand, the visitor lands in Direct. Either the message is already there (send it), or they paste the copy they were given. Which of the two happens is decided in `design` (spec §8 Q2).

If Instagram can't open the conversation, the visitor stays on the product page. This covers having no app, not being signed in, or having no account. The page shows the brand's Instagram profile name and lets them copy the message in one action, so they leave knowing what to send and where.

### Flow: US-03 — Open a shared link and trust the state

```mermaid
flowchart TD
    A[SCR-05 Instagram post, story or bio] -->|sees preview card: photo, name, price| B[Opens the shared product link]
    B --> C{Is the product hidden?}
    C -->|no| D[SCR-01 Product page in its current availability]
    C -->|yes| E[SCR-02 Page not found]
    D --> F{Changed since the link was shared?}
    F -->|no| G[Same state as when shared]
    F -->|yes, at least 10 minutes ago| H[New state shown, e.g. sold out]
    E -->|goes on| I[Home page]
```

A social follower meets a product link in Instagram, in a post, a story or the bio, and sees a preview card with the main photo, the name and the price. Opening it leads to the product page in its current state. If the owner changed it at least 10 minutes earlier, for example marking it sold out, the follower sees the new state, not the one at sharing time. If the product has been hidden since, the follower gets the page-not-found screen instead, with a way on to the home page.

### Flow: US-04 — Ask about a sold-out item

```mermaid
flowchart TD
    A[SCR-03 Search result or SCR-05 old Instagram link] --> B[SCR-01 Product page, sold out]
    B -->|sees label sold out, photos, details, no price| C{Interested in something similar?}
    C -->|yes| D[Chooses ask about a similar item]
    D --> E[Direct handoff with a message naming the sold-out product, see Flow US-02]
    C -->|no| F[Leaves the site or goes to the home page]
```

An old search result or an old Instagram link still leads to the product page after the item is sold. The page says «sold out». It shows the photos and details without the price, lead time, embossing or gift-wrapping notes. The only action is «ask about a similar item». It goes through the same Direct handoff as buying (Flow US-02), with a message that names the sold-out product. Otherwise the visitor leaves or goes to the home page.

### Flow: US-05 — Hide a product without deleting it (visitor side)

```mermaid
flowchart TD
    A[Visitor has the address of a product] --> B{Product state}
    B -->|visible| C[SCR-01 Product page]
    B -->|hidden, or never published| D[SCR-02 Page not found, no trace of the product]
    D -->|chooses the way on| E[Home page]
```

On the public site, hiding a product changes only what a visitor sees at its address. A visible product opens its product page. A hidden product looks exactly like one that never existed: the page-not-found screen with no name, photo or hint, and a way on to the home page. This holds even for an old shared link, and the same applies to a product that was never published. The owner's side, marking a product hidden in the catalog editor, is drawn in roadmap step 7.

### Flow: US-06 — Describe made-to-order and personalisation (visitor side)

```mermaid
flowchart TD
    A[SCR-01 Product page, made to order] --> B[Sees made to order and ready in about N days]
    B --> C{Name embossing offered?}
    C -->|yes| D[Sees name embossing available]
    C -->|no| E[No embossing note]
    D -->|chooses the Direct handoff| F[Order request message inviting initials, see Flow US-02]
    E -->|chooses the Direct handoff| G[Order request message, see Flow US-02]
```

On a made-to-order product the visitor sees «made to order» and «ready in about N days». If the owner marked name embossing as offered, they also see «name embossing available». The Direct handoff then sends an order-request message, which also invites the visitor to add initials when embossing is offered. The same embossing note and invitation appear on in-stock products. The owner's side, entering the lead time and the embossing mark, is drawn in roadmap step 7.

### Flow: US-07 — Find the product in search

```mermaid
flowchart TD
    A[Search visitor types a query] --> B[SCR-03 Search result: product name and brand in title and description]
    B -->|opens it| C[SCR-01 Product page at its permanent address]
    C --> D[Flow US-01 continues]
```

A search visitor sees the product in the search results. The title and description name the item and the brand in the page's language. Opening the result lands on the product page at its permanent address, which stays the same after a rename or a price change, so old results keep working. From there Flow US-01 continues.

### Out of scope — no UI in this step

- **US-08: Know when a product can't be published.** In this step a stopped publication has no screen: the live site simply stays on its last complete version (spec AC-03, AC-04, AC-08, AC-09). How the reason reaches the business owner is spec §8 Q1, and the owner-facing screens belong to the catalog editor (roadmap step 7).

## AC coverage

| AC | Shown by | Notes |
|---|---|---|
| AC-01 | Flow US-01 → «in stock» branch → materials, dimensions, colours shown | Gift-wrapping note is page content, detailed in `screens` |
| AC-02 | Flow US-02 → «Instagram can open a conversation» → SCR-04 | Filled-in vs pasted message is spec §8 Q2 |
| AC-03 | N/A: no UI in this step | A stopped publication has no visitor-facing screen; the live page simply stays as it was |
| AC-04 | N/A: no UI in this step | Same as AC-03 |
| AC-05 | Flow US-05 → «hidden, or never published» → SCR-02; Flow US-03 → «hidden» → SCR-02 | |
| AC-06 | Flow US-04 → sold-out page → «ask about a similar item» | |
| AC-07 | Flow US-06 → «embossing offered» → order request inviting initials | |
| AC-08 | N/A: no UI in this step | Same as AC-03 |
| AC-09 | N/A: no UI in this step | Same as AC-03 |
| AC-10 | Flow US-03 → «changed at least 10 minutes ago» → new state shown | |
| AC-11 | Flow US-07 → SCR-03 → SCR-01 at its permanent address | |
| AC-12 | Flow US-02 → «Instagram can't open a conversation» → SCR-01 profile name and copy message | |
| AC-13 | Flow US-01 → «optional details filled in? no» → empty details left out | |
| AC-14 | Flow US-05 → hidden product stays on SCR-02 | The publication side of AC-14 has no UI in this step |
