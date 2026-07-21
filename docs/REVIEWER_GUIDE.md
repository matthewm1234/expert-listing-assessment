# Reviewer guide

## Review links

- **Source code:** [GitHub repository](https://github.com/matthewm1234/expert-listing-assessment)
- **Android review build:** [EAS build page](https://expo.dev/accounts/msquare123/projects/expert-listing-assessment/builds/2903dfab-ea34-4b39-a81d-f4248e86eadb)
- **Direct APK:** [Download APK](https://expo.dev/artifacts/eas/jr2ekvSvmoXQtg6PHiGPgCcCRdxlk3NPWZAVLMentJc.apk)
- **Hosted API readiness:** [Render health endpoint](https://expert-listing-api.onrender.com/api/health/ready)
- **Screen recording:** [Google Drive walkthrough](https://drive.google.com/file/d/1OlCM9mnZks0BIyo8EIdQ3fVa2wErLia2/view?usp=sharing)
- **Screenshots:** [`docs/screenshots`](./screenshots/README.md)

## Fastest review path

1. Open the EAS build page and install the Android APK.
2. Launch the app directly from the Android launcher; Metro and local services are not required.
3. Allow a short time for the first feed request if the free Render service is waking after inactivity, then use **Retry** if needed.
4. Follow the walkthrough below.

## Quick walkthrough

1. Open the Property feed and scroll to confirm cursor pagination.
2. Tap an unliked heart and observe the immediate optimistic update.
3. Tap the green heart again to unlike the post and confirm the count returns correctly.
4. Open comments and add a short comment.
5. Switch to General and Request.
6. Open the menu and inspect Trending Locations, Hot Requests, Top Communities, and filters.
7. Apply a location filter and confirm the API-backed feed changes.
8. Clear the filters.

## Hosted API check

The public readiness endpoint should return `status: ok` and `database: connected`:

```text
https://expert-listing-api.onrender.com/api/health/ready
```

The repository also contains read-only and mutation smoke tests:

```bash
API_BASE_URL='https://expert-listing-api.onrender.com/api' npm run smoke:api
API_BASE_URL='https://expert-listing-api.onrender.com/api' npm run smoke:api -- --mutations
```

## Local review

Prerequisites:

- Node.js 22
- npm
- Docker Desktop
- Android Studio, Xcode, or Expo Go

From the repository root:

```bash
nvm use
npm ci
cp server/.env.example server/.env
cp mobile/.env.example mobile/.env
npm run db:up
npm run db:deploy
npm run db:seed
npm run check
```

Start the API:

```bash
npm run dev:server
```

Start Expo in a second terminal:

```bash
npm run dev:mobile
```

For Android Emulator, set this in `mobile/.env`:

```text
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api
```

## Scope boundaries

Implemented:

- cursor-paginated API-backed feeds
- Property, General, and Request tabs
- property, general, and request card variants
- optimistic idempotent like/unlike toggles
- comments list and composer
- sidebar discovery sections
- server-side filters
- deterministic PostgreSQL schema and seed
- cached property and avatar images
- loading, error, retry, empty, and pagination states

Intentionally not implemented:

- authentication and account creation
- listing creation and uploads
- payments
- functional Search/List/Notification/Profile destinations
- share and bookmark actions
- Socket.IO event replay and production feed fan-out

These omissions follow the assessment's stated scope and three-day delivery constraint.
