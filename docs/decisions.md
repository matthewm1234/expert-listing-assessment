# Technical decisions

This document summarises the main engineering choices in the final implementation.

## Project structure

- The mobile app and API share one npm workspace so installation and quality checks can run from the repository root.
- Node.js 22 is used locally, in CI, and on Render.
- The application remains a modular monolith; the assessment does not need microservices, queues, or Redis.

## API and database

- Express handles all mobile data access. The app never connects directly to PostgreSQL.
- Zod validates request inputs and runtime API responses.
- Prisma migrations are committed to source control and applied separately from application startup.
- Development and test databases are separate, and the seed uses deterministic upserts so it can be rerun safely.
- Liveness and database readiness use separate endpoints.

## Feed queries

- Posts use opaque keyset pagination ordered by `createdAt DESC, id DESC`.
- The API requests `limit + 1` rows to determine whether another page exists without a separate count query.
- Feed filters are applied in PostgreSQL and included in the TanStack Query key, giving each feed/filter combination its own cache.
- The sidebar uses one bounded discovery endpoint for locations, requests, communities, and filter options.

## Likes and comments

- `(postId, userId)` is the `Like` primary key, which prevents duplicate likes at the database layer.
- Like and unlike requests are idempotent. The mobile app updates optimistically, then reconciles with the server response or rolls back on failure.
- Comments are returned in stable chronological order, validated to 1–500 characters, and created transactionally with an updated count.

## Mobile state and media

- TanStack Query manages server state and cursor pagination; local component state is used for temporary UI choices such as draft filters.
- Feed types and filter combinations have independent caches.
- Images are served as optimized WebP assets by the API. Database rows store relative paths, and the API maps them to environment-specific public URLs.
- `expo-image` provides caching and fixed image dimensions to reduce layout movement while scrolling.

## Design scope

- The supplied Figma defines the visual direction for the feed shell and cards.
- Required states that were not shown separately—tabs, comments, filters, loading, retry, and empty states—use the same visual language.
- Search, List, Notification, Profile, share, bookmark, and listing creation remain visual placeholders because their behaviour is outside the requested scope.

## Hosted review environment

- Supabase provides hosted PostgreSQL through the session pooler.
- Render hosts the Express API and checks `/api/health/ready` before marking a deployment healthy.
- EAS Build produces an installable Android preview APK using public mobile environment variables only.
