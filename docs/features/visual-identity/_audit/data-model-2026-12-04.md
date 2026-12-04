# Audit — data-model visual-identity (2026-12-04)

## Outcome

- **Staged migrations: none.** The repo has no database (`architecture-map.md`: `migration_tool: ""`, §Migrations; repo ADR-0002), and this feature changes no content schema (SAD §6: "No flow persists anything"). `docs/features/visual-identity/migrations/` was deliberately not created. This is the valid "no schema change" outcome.
- **Promote-time hint for `implement`:** nothing to promote. There is no live `migrations/` tree, and no content-schema commit is needed: `schema.ts`, `public/admin/config.yml` and the demo content stay unchanged.

## Conventions derived (and followed)

| Topic | Source | Applied |
|---|---|---|
| Storage / tool | ADR-0002, map §Datastores | JSON in git, zod, Sveltia CMS: unchanged |
| Entity touched | product-page `data-model.md` | `site_settings` (`content/site.json`), read-only |
| Content access | CLAUDE.md "Content access" | only `getSiteSettings` in `src/lib/content/settings.ts` |

## Deviations / notes for later stages

- The site-wide 404 (`src/app/not-found.tsx`, ADR-0004) has no locale. It reads the handle through `getSiteSettings` with either locale (the handle is not localized), never by importing `content/site.json` directly. `tasks` should keep that rule in the 404 task.
- `messages/{uk,en}.json` gain a `Site` namespace. These are UI strings, not content: no zod schema and no `config.yml` change.

## Drift detection

- **Domain types vs schema:** none possible. The types are `z.infer` of the schemas.
- **`config.yml` vs `schema.ts`:** in sync (`npx vitest run src/lib/content`: 36/36 passed).
- **Demo content:** `content/site.json` holds `instagramHandle: "pundyk_leathercraft"`, which matches spec §6.1. No drift, no `_drift/` files.

## Self-check (4 mandatory)

| Check | Result |
|---|---|
| Naming matches the repo | pass (no new keys) |
| Down reversibility | pass (N/A, nothing to reverse) |
| FK "indexes" | pass (N/A, singleton with no relations) |
| Convention adherence | pass |

ER diagram: `mmdc` unavailable. Structural lint passed (one entity block, `type name` attribute lines).

## TBD

None.

## Next

`/sdd:api visual-identity` is N/A: no endpoint, event or public signature changes. On route `quick` it is auto-skipped, so `/sdd:tasks visual-identity` is next.
