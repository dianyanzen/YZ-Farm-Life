# Local development setup

Use a separate game checkout with Node.js 24 and `npm ci`. Read [AGENTS.md](../AGENTS.md) and the [deployment policy](DEPLOYMENT_POLICY.md).

- Copy `.env.example` to `.env.local` and use authorized test environment values. Never commit secrets.
- Start local development with `npm run dev`.
- Run `npm run qa:check` or `npm run qa:release` for candidate QA. Browser fixtures do not require live player data.
- Do not execute historical agricultural SQL or reset/migrate a live database. Do not create Supabase or Vercel projects without approval.
- Use separate QA accounts for login/save tests according to policy.

A complete public clean-clone setup remains unverified; report missing fixtures or assets. Pre-migration agricultural setup instructions are historical and available in Git history.
