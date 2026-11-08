# Rules

1. MongoDB is the source of truth for dynamic business data.
2. No fake production data; no hardcoded product arrays; no mock API in production.
3. No secrets in code or client bundles; `.env.example` has placeholders only.
4. Sensitive operations validated on the backend; admin permissions checked server-side.
5. Reuse existing components; keep design consistent with Design.md.
6. Do not delete working features without authorization.
7. **Never push to GitHub without explicit permission** (owner has approved push + PR for this initial build).
8. Test before declaring complete; do not claim integrations (R2, email, Turnstile) work unless tested with real credentials.
9. Do not invent contact info, prices, reviews or statistics. Placeholders are clearly labelled.
11. Tests must never touch production data; DB tests refuse database names without "test".
12. Production never relies on local-disk uploads; R2 is required there.
10. Update Memory.md and Phases.md after each significant change.
