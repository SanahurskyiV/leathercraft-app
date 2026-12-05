# Audit — data-model catalog-browsing (2026-12-05)

## Outcome

- **Staged migrations: none.** The repo has no database (`architecture-map.md`: `migration_tool: ""`, §Migrations; repo ADR-0002). `docs/features/catalog-browsing/migrations/` was deliberately not created. This is the valid "no SQL change" outcome; the content-schema change is the persistence change. Nothing was written into any live migrations tree (there is none).
- **Promote-time hint for `implement`:** no sequence number to assign. The equivalent of "promotion" is the single schema commit described in `data-model.md` §Schema change plan: `src/lib/content/schema.ts` + `public/admin/config.yml` + demo content + demo photos, together (CLAUDE.md «Schema changes»).
- **Size of the change:** two optional keys (`product.dateAdded`, `category.image { src, alt? }`), both additive. No rename, no removal, no backfill of owner data.

## Conventions derived (and followed)

| Topic | Source | Applied |
|---|---|---|
| Storage / tool | repo ADR-0002, map §Datastores | JSON in git, zod, Sveltia CMS |
| PK | CLAUDE.md «IDs», feature ADR-0003 | category slug = file name = address, frozen at first publication by the git guard |
| Audit columns | none in repo; git history is the audit trail | none added. `dateAdded` is a business field (listing order), not an audit column, and is owner-editable |
| Delete strategy | product-page ADR-0002 | unchanged; categories get no hidden flag, their visibility is derived (feature ADR-0001) |
| Constraints | zod shapes in `schema.ts`; publication rules in `validate.ts` | shape checks in zod; the time-dependent future-date rule in `validate.ts` with injectable today (SAD §8) |
| Key naming | existing camelCase keys | `dateAdded`, `image.src`, `image.alt` (mirrors `images[].src/alt` on products) |
| Blank values from the editor | `blankToUndefined`, `optionalLocalized` | reused for `dateAdded`, `image.alt`, and a blank `image.src` |
| Localized fields | CLAUDE.md | `image.alt` is `Localized`; the `alt → title` step of the chain lives in the content layer |

## Decisions taken in this stage (defaults, no developer input required)

1. The future-date rule is a `validate.ts` publication rule, not a zod refinement, because "today" must be injectable (SAD §8).
2. The demo backfill keeps every existing product in `wallets` so the product-page e2e specs stay green; new demo categories and two new demo products cover AC-04 and AC-09.
3. The hidden demo product gets a far-future `dateAdded` to prove hidden dates are not checked.

## Deviations / notes for later stages

- The category `slug` key is unchanged, but its rule changes from "fixed at creation" to "correctable until first publication, then frozen" (ADR-0003). This lives in `scripts/check-addresses.ts`, not in the schema.
- Sveltia `datetime` with `default: "{{now}}"` fills the day in the owner's browser time zone. The owner is in Kyiv, and the gate compares against Kyiv time, so a date set just after midnight passes. `implement` should confirm the widget saves a plain `YYYY-MM-DD` with `time_format: false` (no `T00:00Z` suffix); if it does not, `dateSchema` should accept and truncate the suffix.
- Sveltia collection-level `media_folder` for categories: confirm whether the path takes a leading `/` (repo-root-relative) in Sveltia, as it does in Decap.
- `schema.test.ts` drift walker must reach `categorySchema.image` through its wrapper.

## Drift detection

- **Domain types vs schema:** none possible; types are `z.infer` of the schemas.
- **`config.yml` vs `schema.ts`:** in sync today (`npx vitest run src/lib/content`: 2 files, 36/36 passed).
- **Demo content vs the new rules:** no drift; both new keys are optional, and no demo date is in the future except the deliberate hidden one. No `_drift/` files (no SQL).

## Self-check (4 mandatory)

| Check | Result |
|---|---|
| Naming matches the repo | pass: camelCase JSON keys, kebab-case slugs and file names, `image { src, alt }` mirrors product photos |
| Down reversibility | pass (N/A for SQL): one additive commit; `git revert` restores schema, CMS config and demo content together, and no owner data is stranded because both keys are optional |
| FK "indexes" | pass: `product.category` has the in-memory category map and the visible-products-by-category grouping; `category.image.src` has the published-photo set for pruning |
| Convention adherence | pass: deviations listed above, none silent |

ER diagram: `mmdc` unavailable; structural lint passed (cardinality glyphs `||--o{`, `||--o|`; `type name [PK|FK]` attribute lines; quoted multi-word labels).

## TBD

None open in `data-model.md`. The brand photo choice stays the spec §8 open question (a developer asset, outside the schema).

## Next

`/sdd:api catalog-browsing`, or skip it: this feature adds no endpoint, event or public signature beyond content-layer functions (fast-lane N/A) → `/sdd:tasks catalog-browsing`.
