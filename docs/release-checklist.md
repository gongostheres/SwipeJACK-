# Release Checklist

- [ ] `.env.example` matches runtime requirements.
- [ ] `npm run lint` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm run test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run test:e2e` passes on target branch.
- [ ] Health endpoint `/api/health` returns `status: ok`.
- [ ] Manual smoke test: play at least 10 rounds without state corruption.
- [ ] Manual smoke test: refresh page and verify balance/history persistence.
- [ ] Deploy target has Postgres and required env vars configured.
