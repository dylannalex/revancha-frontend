# revancha-frontend

## Secrets: the rule that has no exceptions

**NEVER commit a secret or an environment variable value. Environment files are ALWAYS gitignored.** This repo is meant to be public.

- `.env`, `.env.*`, `.dev.vars` and `.dev.vars.*` never enter git, not even as examples. Document variable names in the README, without values.
- Everything bundled here is public. A secret can never be a `VITE_*` variable; it belongs in the backend.
- Production secrets live only in Cloudflare (`wrangler secret put`) and GitHub Actions secrets.
- `node scripts/check-secrets.mjs` runs in CI and before each commit. Never bypass it.
- If a secret is ever committed, revoke it first. Removing it from history is not enough.

## Rules

- Code, commits and docs are in English. Every user-facing text lives in `src/locales/es.json`, in neutral Spanish, addressing the user as "tú".
- Never hardcode a game rule: read it from `/api/config`.
- Design for a phone first: 44 px touch targets, light and dark.
- The look is a flat 2D board: ink outlines, solid fills, no gradients or blurred shadows. No official logos or artwork of the games.
