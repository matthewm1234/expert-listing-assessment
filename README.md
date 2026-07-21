# Expert Listing

A full-stack mobile assessment built with Expo, React Native, Express, Prisma, and PostgreSQL.

## Current status

The project foundation, backend feed path, and mobile vertical slice are verified locally:

- Expo mobile app and Express API run from one npm workspace
- PostgreSQL runs through Docker Compose
- Prisma migration and deterministic seed complete successfully
- Users, Posts, Comments, and Likes are modelled in PostgreSQL
- `GET /api/posts` provides cursor pagination and server-side filtering
- `GET /api/sidebar` returns ranked discovery sections and database-derived filter options
- the default mobile route exposes paginated Property, General, and Request feeds
- a right-side mobile drawer loads Trending Locations, Hot Requests, Top Communities, and database-derived filter options
- applied sidebar filters are sent directly to `GET /api/posts` and reset cursor pagination
- `POST /api/posts/:id/like` safely creates a like without duplicates
- the mobile feed applies optimistic like updates and rolls back on failure
- `GET /api/posts/:id/comments` lists comments in stable chronological order
- `POST /api/posts/:id/comments` creates validated comments with an authoritative count
- the mobile feed opens a keyboard-safe comments modal for viewing and adding comments
- successful comment creation updates cached comments and the authoritative feed count
- the mobile feed now includes the supplied brand header, people row, fixed bottom navigation, and floating create action
- TypeScript, lint, and test checks pass

The feed deliberately uses basic cards and media placeholders. Final Figma styling, real media rendering, unlike behaviour, bottom navigation, and the profile/story row remain later increments.

## Stack

- **Mobile:** Expo SDK 54, React Native, TypeScript, Expo Router
- **Server state:** TanStack Query
- **API:** Node.js 22, Express 5, TypeScript, Zod
- **Database:** PostgreSQL 17
- **ORM:** Prisma 6
- **Testing:** Jest for mobile, Vitest and Supertest for the API

## Project structure

```text
.
├── mobile/                 Expo application
├── server/                 Express API and Prisma schema
├── docker/postgres/init/   Local test database setup
├── docs/                   API examples, decisions, and design references
├── docker-compose.yml      Local PostgreSQL service
└── render.yaml             API deployment configuration
```

## Prerequisites

- Node.js `>=22.12.0 <23`
- npm
- Docker Desktop
- Android Studio, Xcode, or Expo Go

The required Node version is recorded in `.nvmrc`:

```bash
nvm use
```

## Local setup

Install dependencies and create local environment files:

```bash
npm ci
cp server/.env.example server/.env
cp mobile/.env.example mobile/.env
```

Set `EXPO_PUBLIC_API_URL` in `mobile/.env` for the runtime you use:

| Runtime | Value |
|---|---|
| iOS simulator | `http://localhost:4000/api` |
| Android emulator | `http://10.0.2.2:4000/api` |
| Physical device | `http://<your-computer-ip>:4000/api` |

Start PostgreSQL and prepare the database:

```bash
npm run db:up
npm run db:generate
npm run db:deploy
npm run db:seed
npm run db:seed
npm run db:verify-seed
```

The second seed run confirms that the deterministic upserts are idempotent. The verification command checks the expected users, posts, comments, likes, and post-type distribution.

Run the project checks:

```bash
npm run check
```

Start the API in one terminal:

```bash
npm run dev:server
```

Start Expo in another terminal:

```bash
npm run dev:mobile
```

The bootstrap screen should display:

```text
API and database connected
```

## Health endpoints

### `GET /api/health/live`

Confirms that the Express process is running. It does not query PostgreSQL.

### `GET /api/health/ready`

Checks the API and performs a lightweight database query. It returns `503` with `DATABASE_UNAVAILABLE` when PostgreSQL cannot be reached.

## Posts API

### `GET /api/posts`

Returns posts ordered by `createdAt DESC, id DESC` using an opaque keyset cursor.

Supported query parameters:

- `type`: `PROPERTY`, `GENERAL`, or `REQUEST`
- `cursor`: opaque cursor returned by the previous page
- `limit`: 1–20; defaults to 10
- `location`
- `community`
- `listingStatus`: `FOR_RENT`, `FOR_SALE`, or `REQUESTED`
- `propertyType`

The optional `x-user-id` header controls `viewerHasLiked`. When omitted, the configured demo user is used. Each response includes author data, listing metadata, engagement counts, viewer like state, and `pageInfo`.

```bash
curl -sS \
  -H 'x-user-id: 00000000-0000-4000-8000-000000000001' \
  'http://localhost:4000/api/posts?type=PROPERTY&limit=5'
```

Example requests, including filtered and next-page calls, are available in [`docs/api-examples.http`](./docs/api-examples.http).

## Sidebar API

### `GET /api/sidebar`

Returns the data required by the assessment sidebar in one purpose-built response:

- up to five Trending Locations ranked by post count
- up to five Hot Requests ranked by likes plus comments
- up to five Top Communities ranked by post count
- sorted location, community, listing-status, and property-type filter options derived from PostgreSQL

The endpoint does not require authentication or a viewer header. Hot Requests are selected from a bounded set of recent Request posts and include a short summary, location, community, and engagement count.

```bash
curl -sS 'http://localhost:4000/api/sidebar'
```

The mobile drawer consumes this endpoint, keeps draft selections separate from applied filters, and sends applied filters to `GET /api/posts`.

### `POST /api/posts/:id/like`

Creates a like for the user identified by `x-user-id`, or the configured demo user when the header is omitted. The operation is idempotent, so repeated requests do not create duplicate likes.

```bash
curl -sS -X POST \
  -H 'x-user-id: 00000000-0000-4000-8000-000000000001' \
  'http://localhost:4000/api/posts/10000000-0000-4000-8000-000000000001/like'
```

The response returns the authoritative liked state and like count.

### `GET /api/posts/:id/comments`

Returns comments in stable `createdAt ASC, id ASC` order. The optional `limit` accepts values from 1 to 100 and defaults to 50. A missing post returns `404`; an existing post without comments returns an empty list.

```bash
curl -sS \
  'http://localhost:4000/api/posts/10000000-0000-4000-8000-000000000001/comments?limit=50'
```

### `POST /api/posts/:id/comments`

Creates a comment for the `x-user-id` header, or the configured demo user when the header is omitted. The body is trimmed and must contain between 1 and 500 characters. The response includes the created comment and the authoritative comment count.

```bash
curl -sS -X POST \
  -H 'content-type: application/json' \
  -H 'x-user-id: 00000000-0000-4000-8000-000000000001' \
  -d '{"body":"Is inspection still available?"}' \
  'http://localhost:4000/api/posts/10000000-0000-4000-8000-000000000001/comments'
```

## Mobile feed vertical slice

The default mobile route exposes Property, General, and Request tabs. Each tab requests its matching API post type in five-item pages.

- TanStack Query `useInfiniteQuery` follows the opaque cursor returned by the server.
- Each feed type uses an independent TanStack Query cache, preventing posts and cursors from being mixed across tabs.
- Changing type resets the visible list position while preserving already fetched server-state pages.
- API responses are validated with Zod before entering the query cache.
- `FlatList` supports initial loading, retry, pull-to-refresh, empty, next-page loading, and next-page retry states.
- Cards render cached property media and author avatars served from the Express API, with fixed aspect ratios and initial fallbacks.
- Liking an unliked post updates every cached feed containing that post immediately, then reconciles with the API response.
- Failed like requests restore the previous cache values and show a dismissible error.
- Comment counts open an Expo Router modal with a chronological comments list.
- The composer trims and validates drafts up to 500 characters, preserves failed submissions, and clears only after success.
- Successful submissions append the returned comment and update the authoritative count in every cached feed containing the post.
- Keyboard avoidance keeps the composer usable while typing.
- The header menu opens a right-side drawer backed by `GET /api/sidebar`.
- Trending Locations and Top Communities populate single-select draft filters; filters do not affect the feed until Apply is pressed.
- Location, community, listing status, and property type are included in both the TanStack Query key and the API request, so every combination has independent cursor pages.
- Applied-filter changes remount the visible list at the top while preserving previously fetched cache entries.
- Hot Requests switch to the Request feed and apply their location/community context immediately.
- Empty filtered feeds offer a direct Clear filters action.
- The bootstrap health screen remains available at `/diagnostic`.

## Feed data foundation

PostgreSQL is the feed source of truth, and `GET /api/posts` exposes it through a purpose-built response.

- `User` stores profile and author data.
- `Post` supports `PROPERTY`, `GENERAL`, and `REQUEST` records.
- `Comment` links user-authored comments to posts.
- `Like` uses a composite user/post key so duplicate likes are rejected by the database.

The deterministic seed contains 8 users, 36 posts, 48 comments, and 126 unique likes. The posts are evenly split across the three post types and include varied locations, communities, property types, and listing states for later API filtering tests.

Optimized WebP property and avatar assets are committed under `server/public/images`, served through the API origin, and referenced by deterministic seed records. The API converts stored relative paths into absolute URLs for posts and comments.


## Feed media assets

- Property images and profile avatars are served from `server/public/images` through Express.
- The deterministic seed uses four optimized property images and eight user avatars derived from the supplied assessment design reference.
- `expo-image` uses memory/disk caching, short transitions, fixed API dimensions, and a stable fallback surface.
- Post and comment avatars use API URLs when available and fall back to initials without changing layout.
- Rerun `npm run db:seed` after applying this increment so existing local records receive the new relative asset paths.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev:mobile` | Start Expo |
| `npm run dev:server` | Start the API in watch mode |
| `npm run build` | Generate Prisma Client and build the API |
| `npm run check` | Run type checks, lint, and tests |
| `npm run db:up` | Start PostgreSQL and wait for health |
| `npm run db:down` | Stop PostgreSQL |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:deploy` | Apply checked-in migrations |
| `npm run db:seed` | Apply deterministic feed seed data |
| `npm run db:verify-seed` | Verify seeded feed records and distributions |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:reset:local` | Delete the local database volume |

## Bootstrap verification

The following were verified on macOS with an Android emulator:

- PostgreSQL migration completed
- deterministic seed completed on repeated runs
- `npm run check` passed
- `/api/health/live` returned `200`
- `/api/health/ready` returned `200` with PostgreSQL running
- the mobile app displayed `API and database connected`

## Implementation notes

- The mobile app uses a typed native `fetch` client rather than Axios.
- Process liveness and database readiness are separate checks.
- Development and test databases are separate.
- Local secrets remain in untracked `.env` files.
- The current user is deterministic and hardcoded for the assessment; authentication is outside the current scope.

## Verify the mobile feed and like flow

Run the complete automated gate:

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm run db:verify-seed
npm run check
```

Start the API and mobile app, confirm that Property loads first, then switch through General and Request and verify that each tab shows only its matching post type. Scroll to load the next cursor-linked page, switch back to a previously viewed tab, and confirm its cached data remains available. Pull to refresh, like an unliked post, and confirm that the heart and count update immediately without creating duplicate likes on repeated requests. Open comments from a feed card, submit a valid comment, and confirm that the modal list and feed count update without refetching unrelated posts.

## Feed-card visual system

- Property, General, and Request records now use one typed post-card component with deliberate per-type presentation.
- Author identity, role, post type, and relative time follow the hierarchy in the supplied feed reference.
- Property cards align location and listing status, expose compact property facts and price, and preserve the API-defined image ratio.
- The engagement row uses consistent heart, comment, share, and bookmark affordances; only the assessment-required like and comment actions are enabled.
- General posts remain compact and text-led, while Request posts use a distinct request badge and budget label.
