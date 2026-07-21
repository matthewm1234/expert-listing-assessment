# Submission checklist

## Required functionality

- [ ] Property feed loads from the hosted API.
- [ ] General feed loads from the hosted API.
- [ ] Request feed loads from the hosted API.
- [ ] Cursor pagination loads the next page without duplicates.
- [ ] Like and unlike both respond immediately and survive refresh.
- [ ] Repeated like or unlike requests do not create incorrect counts.
- [ ] Existing comments load.
- [ ] A new comment can be added.
- [ ] The feed comment count updates without a whole-feed refetch.
- [ ] The sidebar opens from the right.
- [ ] Trending Locations, Hot Requests, and Top Communities load.
- [ ] Applied filters change the server-backed feed.
- [ ] Clear filters restores the unfiltered feed.
- [ ] Property and avatar images load from the hosted API.

## Quality gates

- [ ] `npm ci` succeeds from a clean checkout.
- [ ] `npm run release:check` passes.
- [ ] `npm run smoke:api` passes against the hosted API.
- [ ] GitHub Actions is green.
- [ ] No `.env` file or credential is committed.
- [ ] The hosted database contains the deterministic seed.
- [ ] The Render readiness health check is healthy.
- [ ] The Android APK was installed and tested from its public review URL.

## Documentation

- [ ] README contains the hosted API URL.
- [ ] README contains the Android APK URL.
- [ ] README contains the screen-recording link.
- [ ] README contains accurate local setup steps.
- [ ] README explains the schema and endpoints.
- [ ] README explains cursor pagination.
- [ ] README lists implemented and intentionally skipped scope.
- [ ] README records the Figma assumptions.

## Backup evidence

- [ ] Property-feed screenshot added.
- [ ] General-feed screenshot added.
- [ ] Request-feed screenshot added.
- [ ] Sidebar/filter screenshot added.
- [ ] Comments screenshot added.
- [ ] 60–120 second screen recording completed.

## Final repository state

- [ ] Deployment-generated Expo project ID is committed.
- [ ] Working tree is clean.
- [ ] Final commit is pushed.
- [ ] Reviewer links were opened in a private/incognito browser.
- [ ] Submission message contains repository, APK, API, and recording links.
