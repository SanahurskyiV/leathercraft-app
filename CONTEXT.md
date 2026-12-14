---
status: Living
updated_at: "2026-12-05"
---

# Domain Context — pundyk-leathercraft-site

## Glossary

- Availability — the sales state of a product: in stock (a finished item ready to send), made to order (sewn after the buyer asks), or sold out. NOT stock quantity: the site never counts units.
- Brand palette — the brand's own colours: terracotta #8C1F02, cream #FFF4C5 and white #FFFFFF, supplied by the business owner. NOT the helper shades the site derives from them for hover states or long text.
- Business owner — the person who runs the leather workshop, makes and sells the items, and maintains the catalog themselves. NOT the developer, who builds the site but does not run the catalog.
- Catalog — the set of published products and categories visitors can browse. NOT the Instagram feed, which stays the brand's social channel.
- Catalog editor — the place where the business owner adds and changes products and categories. NOT the public site; visitors never reach it.
- Catalog page — the public page that lists every visible product in listing order. NOT the Catalog, which is the whole set of published products and categories.
- Category — a named group of products (wallets, card holders, shoppers, mini bags, glasses cases). NOT a tag: every product belongs to exactly one category.
- Category address — the permanent public address of a category page, set by the business owner when creating the category and frozen at its first publication. NOT the category name, which may change.
- Category page — the public page that lists the visible products of one category; it exists only while the category holds a visible product. NOT a Category, which is the group itself.
- Category photo — an optional photo the business owner sets on a category for its home-page tile and share preview. NOT a product photo, which belongs to one product.
- Date added — the day a product counts as added, filled in by the catalog editor and changeable by the business owner; it orders listings and is never shown to visitors. NOT the publication date.
- Developer — the person who builds and maintains the site's code. NOT a catalog author in normal operation.
- Direct handoff — the buy action on a product page: it opens an Instagram Direct conversation with the brand together with a ready message that names the product. NOT checkout: no order, payment or reservation is recorded on the site.
- Gift wrapping — free gift packaging the brand offers with every purchase. NOT a product option the visitor selects.
- Hidden product — a product the business owner keeps in the catalog editor but withholds from the public site. NOT a sold-out product, which stays visible.
- Home page — the public start page: a short introduction to the workshop, category tiles, a selection of available products and a link to the catalog page. NOT the catalog page.
- Lead time — how long a made-to-order product takes to make, stated in days. NOT delivery time, which belongs to the delivery terms.
- Listing — any public page or block that shows product cards: the home page's selection, the catalog page or a category page. NOT a product page.
- Logo — the brand's wordmark «PUNDYK» with «leathercraft» beneath, as the business owner designed it, shown on the site as her exported image. NOT the heading typeface, which only resembles it.
- Name embossing — personalisation by pressing initials or a name into the leather. The owner dropped the service on 2026-12-14: the site no longer offers it. NOT a colour choice.
- Product — one item design the brand sells, with photos, a price in hryvnias, availability and details (materials, dimensions, colours). NOT a variant: colours are listed for information, not selected.
- Product card — a product's summary in a listing: main photo, name, price (none when sold out) and availability label, opening the product page. NOT the product page.
- Product page — the public page for one product. NOT a category or catalog listing page.
- Page address — the permanent public address of a product page, set by the business owner when creating the product and frozen at its first publication. NOT the product name, which may change.
- Publication — making the current catalog content live on the public site; it starts automatically after every saved change, and if any visible product breaks a publication rule, or a category holding a visible product breaks its address rule, the whole publication stops and the site stays on its last complete version. NOT saving in the catalog editor.
- Search visitor — someone who reaches the site from a search engine and does not yet know the brand. NOT a social follower.
- Share preview — the title, description and photo that Instagram or a messenger shows for a shared site link. NOT a page on the site.
- Social follower — someone who already follows the brand on Instagram, Threads or TikTok and opens the site through a shared link. NOT a search visitor.
- Site settings — the catalog-wide values the business owner keeps apart from products: the brand's single Instagram profile and the gift-wrapping note. NOT per-product details.
- Visitor — anyone browsing the public site: a search visitor or a social follower.

## Invariants

- A product shown to visitors always has a Ukrainian name and description, a price, an availability, at least one photo and an existing category. A hidden product is exempt until it stops being hidden.
- A made-to-order product always states its lead time.
- A hidden product never appears on the public site and is never offered to search engines.
- A product's page address never changes after its first publication and is never reused by another product.
- A category's address never changes after its first publication and is never reused by another category.
- Listings show only visible products, and a category appears on the public site only while it holds a visible product.

## Out of scope

- Cart, payment or order records on the site — the purchase happens in Instagram (idea brief §5).
- International delivery — the business does not ship abroad (idea brief §6).
