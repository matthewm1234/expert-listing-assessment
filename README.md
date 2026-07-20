# Expert Listing

A full-stack mobile assessment built with Expo, React Native, Express, Prisma, and PostgreSQL.

## Current status

The project foundation is complete and verified locally. The first backend feature increment now adds the relational feed-data foundation:

- Expo mobile app and Express API run from one npm workspace
- PostgreSQL runs through Docker Compose
- Prisma migration and deterministic seed complete successfully
- Users, Posts, Comments, and Likes are modelled in PostgreSQL
- deterministic feed records support later pagination and filter work
- mobile readiness screen connects to the API and database
- TypeScript, lint, and test checks pass

The cursor-paginated posts API and mobile feed UI remain separate increments.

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

Example requests are available in [`docs/api-examples.http`](./docs/api-examples.http).


## Feed data foundation

This increment establishes the PostgreSQL source of truth before exposing feed endpoints.

- `User` stores profile and author data.
- `Post` supports `PROPERTY`, `GENERAL`, and `REQUEST` records.
- `Comment` links user-authored comments to posts.
- `Like` uses a composite user/post key so duplicate likes are rejected by the database.

The deterministic seed contains 8 users, 36 posts, 48 comments, and 126 unique likes. The posts are evenly split across the three post types and include varied locations, communities, property types, and listing states for later API filtering tests.

Media metadata is stored with property posts, while optimized static assets and media serving remain a later increment.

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

## Verify this increment

After applying the feed-data foundation, run:

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
npm run db:seed
npm run db:verify-seed
npm run check
```
