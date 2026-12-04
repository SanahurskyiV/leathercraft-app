# Audit — data-model product-page (2026-12-04)

## Outcome

- **Staged migrations: none.** The repo has no database (`architecture-map.md`: `migration_tool: ""`, §Migrations; repo ADR-0002). `docs/features/product-page/migrations/` was deliberately not created. This is the valid "no SQL change" outcome; the content-schema change is the persistence change.
- **Promote-time hint for `implement`:** there is no live `migrations/` tree and no sequence number to assign. The equivalent of "promotion" is the single schema commit described in `data-model.md` §Schema change plan: `src/lib/content/schema.ts` + `index.ts` + `public/admin/config.yml` + demo content + new `content/site.json` + placeholder photos, together (CLAUDE.md «Schema changes»).

## Conventions derived (and followed)

| Topic | Source | Applied |
|---|---|---|
| Storage / tool | ADR-0002, map §Datastores | JSON in git, zod, Sveltia CMS |
| PK | ADR-0003, CLAUDE.md «IDs» | slug = file name; no numeric ids |
| Audit columns | none in repo; git history is the audit trail | none added |
| Delete strategy | feature ADR-0002 | `hidden` flag (status); a file may be hard-deleted only while never published (ADR-0003 guard) |
| Constraints | zod refinements in `schema.ts` | base + visible layers; cross-file category check in the content layer |
| Key naming | existing keys (`slug`, `availability`, `images`) | camelCase: `hidden`, `materials`, `dimensions`, `colors`, `leadTimeDays`, `embossing`, `instagramHandle`, `giftWrapping` |
| Localized fields | CLAUDE.md | `{ uk, en? }`, fallback only in `resolveLocalized` |

## Decisions taken with the developer (2026-12-04)

1. New products created in the editor start **hidden** (`config.yml` `default: true`); files without the key stay visible.
2. `dimensions` and colour names are **bilingual** `Localized` values.

## Deviations / notes for later stages

- Key `title` kept for what the spec calls the product name (no rename of an existing key).
- SAD §5 places site settings in `src/lib/content/site.ts`; the existing `src/lib/site.ts` (`SITE_URL`) stays as is. Two files with the same base name in different folders — `tasks` may prefer `src/lib/content/settings.ts` to avoid confusion.
- `images[].alt` relaxes from required to optional (spec §5 Photos) — a loosening of an existing rule.
- The drift test's zod-tree walker must learn to unwrap the blank-string normalisation wrapper; the broken-product test must move to the visible schema.
- Address guard definition of "published" (any commit with the file and `hidden` not `true`) is derived here from spec §5 + ADR-0003; the algorithm itself is `tasks`/`implement` work.

## Drift detection

- **Domain types vs schema:** none possible — types are `z.infer` of the schemas.
- **`config.yml` vs `schema.ts`:** in sync today (`npx vitest run src/lib/content`: 5/5 passed).
- **Demo content vs the new visible rules:** **drift** — both demo products have `images: []` (breaks AC-04), and `demo-card-holder` is `made_to_order` without `leadTimeDays` (breaks AC-08). Fix: the demo backfill in `data-model.md` §Schema change plan, in the same commit as the schema. No `_drift/` files (no SQL).

## Self-check (4 mandatory)

| Check | Result |
|---|---|
| Naming matches the repo | pass — camelCase JSON keys, kebab-case slugs/file names |
| Down reversibility | pass (N/A for SQL) — the change is one commit; `git revert` restores schema, CMS config and demo content together, and every new key is optional so no owner data is stranded |
| FK "indexes" | pass — the only reference, `product.category`, has the in-memory category lookup (AC-09) |
| Convention adherence | pass — deviations listed above, none silent |

ER diagram: `mmdc` unavailable; structural lint passed (valid cardinality glyphs `||--o{`, `type name [PK\|FK]` attribute lines, quoted multi-word labels).

## TBD

None open in `data-model.md`.

## Next

`/sdd:api product-page` — or skip it: this feature adds no endpoint, event or public signature beyond the content-layer functions (fast-lane N/A).
