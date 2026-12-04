---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
ticket: "roadmap step 2 — product-page"
---

# 0001 — Gate publication on content validation and email the owner via the CI check

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

A visible product that breaks a publication rule (spec §5 Product rules, AC-03, AC-04, AC-08, AC-09) must stop the publication. The live site must stay on its last complete version, and the reason must reach the business owner in plain words (US-08). The site has no server runtime (repo ADR-0001), and the owner works only in the catalog editor, which commits to GitHub (repo ADR-0002). Before this decision, a failed build was visible only to the developer (spec §8 Q1).

## Decision drivers

- Spec §5 Product rules: "If any visible product breaks a publication rule, the whole publication stops and the live site stays on its last complete version."
- Spec US-08: the owner must be told in plain words.
- Running cost of $0 per month, and no new service to operate (architecture map guiding constraint).
- From roadmap step 7 the owner signs in to the editor with their own GitHub account, so their commits carry their identity (repo ADR-0002). Until step 7 ships, catalog commits come from the developer.

## Considered options

1. **Validation fails the build. The CI check writes plain-language reasons to its job summary, and GitHub emails the account that made the failing commit.** No new service.
2. **Validation fails the build, and Cloudflare's deployment-failure notification sends an email.** Cloudflare notifications go to the Cloudflare account, which is the developer's, not the owner's.
3. **Show a publication status inside the catalog editor.** This needs a custom editor widget polling build status: more code, and a fork of the editor's behaviour.

## Decision outcome

**Chosen:** Option 1. It reaches the owner with no new infrastructure, because the owner's own GitHub identity triggers the check. The same gate, including the address guard (ADR-0003), also blocks the Cloudflare build, so the gate does not depend on CI succeeding.

## Consequences

**Positive**
- One validator is the single source of the publication rules, used by the build, the CI check and the tests.
- The live site is never half-broken. Cloudflare keeps the previous deployment when the build fails.
- No new service, no cost.

**Negative**
- GitHub's notification email is in English and generic. The plain-Ukrainian reason is one click away, in the job summary, not in the email itself.
- The owner's GitHub notification settings could suppress the email. Onboarding must check them (sad.md §11).
- The email reaches the owner only once roadmap step 7 gives them their own GitHub sign-in. Until then it goes to the developer, who relays it (sad.md §11).
- One invalid visible product holds back every other change until it is fixed (accepted in spec §5).

**Neutral**
- Option 3 can be added later on top of the same validator if the email proves insufficient.

## Links

- Spec: [[../spec.md]] US-08, AC-03, AC-04, AC-08, AC-09, §8 Q1
- SAD: [[../sad.md]] §4 B, §8
- Related ADR: [[0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly]]
