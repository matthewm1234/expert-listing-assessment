# Reviewer guide

## Fastest review path

The final submission should provide these links at the top of `README.md`:

- Android internal-distribution APK
- hosted API health endpoint
- short screen recording
- GitHub repository

The hosted API can take longer on its first request after an idle period. The mobile app exposes retry states rather than hiding failures.

## Suggested two-minute walkthrough

1. Open the app on the Property feed.
2. Scroll to confirm cursor pagination.
3. Tap an unliked heart and observe the immediate optimistic update.
4. Open comments and add a short comment.
5. Switch to General and Request.
6. Open the menu and inspect Trending Locations, Hot Requests, Top Communities, and filters.
7. Apply a location filter and confirm the feed changes.
8. Clear the filters.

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
