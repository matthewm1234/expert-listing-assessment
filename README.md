# Expert Listing Technical Assessment

A full-stack real-estate social feed built with Expo, React Native, Express, Prisma, and PostgreSQL.

## Review links

| Deliverable | Link |
|---|---|
| Source code | [GitHub repository](https://github.com/matthewm1234/expert-listing-assessment) |
| Android review build | [EAS build page](https://expo.dev/accounts/msquare123/projects/expert-listing-assessment/builds/2903dfab-ea34-4b39-a81d-f4248e86eadb) |
| Direct Android APK | [Download the final APK](https://expo.dev/artifacts/eas/jr2ekvSvmoXQtg6PHiGPgCcCRdxlk3NPWZAVLMentJc.apk) |
| Hosted API readiness | [Render health endpoint](https://expert-listing-api.onrender.com/api/health/ready) |
| Screen recording | [Google Drive walkthrough](https://drive.google.com/file/d/1OlCM9mnZks0BIyo8EIdQ3fVa2wErLia2/view?usp=sharing) |
| Screenshots | [Screenshot gallery](./docs/screenshots/README.md) |

The Android build was tested with Metro, the local API, and local PostgreSQL stopped. It communicates with the hosted Render API and Supabase PostgreSQL database. The first API request can take a short time after the free Render service has been idle; the app provides a Retry state.

Deployment steps are documented in [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md), and [`docs/REVIEWER_GUIDE.md`](./docs/REVIEWER_GUIDE.md) provides a quick review path.

### Preview

<p align="center">
  <img src="./docs/screenshots/01-property-feed.jpg" width="220" alt="Property feed" />
  <img src="./docs/screenshots/04-sidebar-filters.jpg" width="220" alt="Sidebar discovery and filters" />
  <img src="./docs/screenshots/05-comments.jpg" width="220" alt="Comments flow" />
</p>

## What was implemented

### Mobile

- Property, General, and Request feed tabs
- cursor-based infinite scrolling with independent query caches
- pull-to-refresh, loading, retry, empty, and pagination states
- property, general, and request card variants based on the supplied design
- cached property images and profile avatars with fixed dimensions
- optimistic like/unlike toggles with rollback and authoritative server reconciliation
- comments modal with existing comments and a keyboard-safe composer
- right-side sidebar containing:
  - Trending Locations
  - Hot Requests
  - Top Communities
  - location, community, listing-status, and property-type filters
- server-side filtered feeds with draft/apply/clear behavior
- fixed application navigation and floating create affordance matching the supplied feed shell

### Backend

- Express API with Zod validation and consistent success/error envelopes
- PostgreSQL schema for Users, Posts, Comments, and Likes
- deterministic seed with 8 users, 36 posts, 48 comments, and 126 unique likes
- opaque keyset pagination
- database-enforced unique likes
- transactional comment creation and authoritative counts
- PostgreSQL-backed sidebar discovery aggregates
- static optimized WebP media served by the API
- liveness and database-readiness endpoints
- graceful shutdown and structured request logging

### Quality

- strict TypeScript
- mobile tests with Jest and React Native Testing Library
- API tests with Vitest and Supertest
- GitHub Actions for checks and production API compilation
- hosted API smoke-test script

## Stack

| Layer | Technology |
|---|---|
| Mobile | Expo SDK 54, React Native, TypeScript, Expo Router |
| Server state | TanStack Query |
| Images | `expo-image` |
| API | Node.js 22, Express 5, TypeScript, Zod |
| Database | PostgreSQL 17 locally; Supabase Postgres when hosted |
| ORM | Prisma 6.19 |
| Hosting | Render API and EAS Android internal distribution |
| Testing | Jest, React Native Testing Library, Vitest, Supertest |

## Architecture

```text
Expo React Native app
        |
        | HTTPS JSON
        v
Express API on Render
        |
        | Prisma
        v
Supabase PostgreSQL
```

The mobile app never connects directly to PostgreSQL. All feed data, likes, comments, sidebar discovery, and filters pass through purpose-built Express routes.

The application is a modular monolith. Redis, queues, microservices, precomputed feeds, and persistent event replay were not needed for the requested scope.

## Repository structure

```text
.
├── mobile/                   Expo React Native application
├── server/                   Express API, Prisma schema, and seed
├── server/public/images/     Optimized deterministic demo media
├── docker/postgres/init/     Local test database initialization
├── scripts/                  Hosted API smoke test
├── docs/                     Decisions, deployment, review, and evidence
├── docker-compose.yml        Local PostgreSQL 17
├── render.yaml               Render Blueprint
└── package.json              npm workspace commands
```

## Database schema

### `User`

Stores display name, username, role label, avatar path, and timestamps.

### `Post`

Supports `PROPERTY`, `GENERAL`, and `REQUEST` records, including optional location, community, listing status, property type, price/budget, bedrooms, bathrooms, and image metadata.

Important indexes begin with the fields used by feed filtering and ordering:

- `(type, createdAt DESC, id DESC)`
- `(location, type, createdAt DESC)`
- `(community, type, createdAt DESC)`
- `(listingStatus, type, createdAt DESC)`

### `Comment`

Links an author to a post and is returned in stable `createdAt ASC, id ASC` order.

### `Like`

Uses `(postId, userId)` as its composite primary key, so duplicate likes are impossible at the database layer.

## Pagination decision

`GET /api/posts` uses keyset pagination rather than offset pagination.

Posts are ordered by:

```text
createdAt DESC, id DESC
```

The opaque cursor contains the last returned post's timestamp and ID. The server requests `limit + 1` rows to determine whether another page exists. This keeps pagination stable when newer posts are inserted and avoids increasingly expensive large offsets.

## API endpoints

Base path:

```text
/api
```

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health/live` | Express process liveness |
| `GET` | `/health/ready` | API and PostgreSQL readiness |
| `GET` | `/posts` | Cursor-paginated and filtered feed |
| `POST` | `/posts/:id/like` | Idempotently like a post |
| `DELETE` | `/posts/:id/like` | Idempotently unlike a post |
| `GET` | `/posts/:id/comments` | Fetch comments |
| `POST` | `/posts/:id/comments` | Add a validated comment |
| `GET` | `/sidebar` | Discovery sections and filter options |

Example requests are available in [`docs/api-examples.http`](./docs/api-examples.http).

### `GET /api/posts`

Supported query parameters:

- `type`: `PROPERTY`, `GENERAL`, or `REQUEST`
- `cursor`: opaque cursor returned by the previous page
- `limit`: 1–20
- `location`
- `community`
- `listingStatus`: `FOR_RENT`, `FOR_SALE`, or `REQUESTED`
- `propertyType`

The optional `x-user-id` header controls `viewerHasLiked`. When it is absent, the configured demo user is used.

### Like and unlike

`POST /api/posts/:id/like` idempotently creates the viewer like. `DELETE /api/posts/:id/like` idempotently removes it. Repeating either request does not inflate or reduce the count more than once.

### Comments

Comment bodies are trimmed and must contain 1–500 characters. Successful creation returns both the created comment and the authoritative comment count.

## Local setup

### Prerequisites

- Node.js `>=22.12.0 <23`
- npm
- Docker Desktop
- Android Studio, Xcode, or Expo Go

Use the repository Node version:

```bash
nvm use
```

Install and create local environment files:

```bash
npm ci
cp server/.env.example server/.env
cp mobile/.env.example mobile/.env
```

Set the mobile API URL for your runtime:

| Runtime | `EXPO_PUBLIC_API_URL` |
|---|---|
| iOS simulator | `http://localhost:4000/api` |
| Android emulator | `http://10.0.2.2:4000/api` |
| Physical device | `http://<your-computer-lan-ip>:4000/api` |

Prepare PostgreSQL:

```bash
npm run db:up
npm run db:generate
npm run db:deploy
npm run db:seed
```

The seed is deterministic and can be run repeatedly without duplicating its records:

```bash
npm run db:seed
```

Start the API:

```bash
npm run dev:server
```

Start Expo in another terminal:

```bash
npm run dev:mobile
```

## Verification

Run all type checks, lint, and tests:

```bash
npm run check
```

Run the complete pre-release local gate:

```bash
npm run release:check
```

With the API running, test the complete read-only API path:

```bash
npm run smoke:api
```

For a hosted API:

```bash
API_BASE_URL='https://expert-listing-api.onrender.com/api' npm run smoke:api
```

Run hosted like/comment mutations once:

```bash
API_BASE_URL='https://expert-listing-api.onrender.com/api' \
npm run smoke:api -- --mutations
```

Mutation mode adds one smoke-test comment to the selected post.

## Figma assumptions

The supplied Figma focused on the main feed rather than showing every required state. I used it for the visual direction and extended the same design language to:

- Property, General, and Request tabs
- open right-side sidebar
- filters and applied-filter state
- comments modal and composer
- Request card treatment
- loading, error, retry, and empty states

Property is the initial feed. The sidebar opens from the right because its entry button is in the top-right header. Filters are applied on the server rather than hiding already-fetched rows on the device.

Property cards retain the Figma layout while also displaying structured listing details and price from the API, as these fields provide useful context without changing the core interaction design.

## Implemented versus intentionally skipped

### Implemented

- all endpoints explicitly required by the assessment
- real PostgreSQL-backed feed data
- real API calls for feed, likes, comments, discovery, and filters
- cursor pagination
- optimistic interaction feedback
- mobile sidebar and filtered feed behavior
- responsive dark mobile layout based on the supplied feed
- deterministic setup and seed instructions
- automated tests and hosted smoke checks

### Intentionally skipped

- authentication, registration, and email verification
- listing creation and image uploads
- payments
- functional Search, List, Notification, and Profile screens
- share and bookmark behavior
- full image gallery and video playback
- Redis, queues, microservices, and precomputed feeds
- Socket.IO event replay and reconnect synchronization

These items were outside the requested scope or were not needed to demonstrate the required feed experience.

## Possible next steps

If the product grew beyond the assessment scope, the next steps would include:

- object storage and CDN-generated image variants
- persistent real-time events and reconnect replay
- event versioning for likes, comments, and listing status
- a “New posts available” banner to preserve scroll position
- rate limiting and authenticated users
- metrics for feed latency, image load time, and dropped frames
- Redis, queues, or precomputed feeds only when measured traffic justifies them

## Release verification

The final release was verified on Android against the hosted environment:

- EAS preview build completed successfully and was installed from the final build artifact
- the app worked with Metro, the local API, Docker, and local PostgreSQL stopped
- Property, General, and Request feeds loaded from Render/Supabase
- cursor pagination, sidebar filters, comments, optimistic like, and optimistic unlike were manually verified
- the hosted read-only and mutation smoke tests passed
- `npm run release:check` passed with 57 mobile tests and 43 server tests

## Documentation

- [Technical decisions](./docs/decisions.md)
- [API examples](./docs/api-examples.http)
- [Deployment guide](./docs/DEPLOYMENT.md)
- [Reviewer guide](./docs/REVIEWER_GUIDE.md)
- [Screen recording](./docs/recording/README.md)
