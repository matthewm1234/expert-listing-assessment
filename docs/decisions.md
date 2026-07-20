# Technical decisions

This file records the main bootstrap choices that affect local development and later feature work.

- Use one npm workspace for the `mobile` and `server` applications.
- Use Node.js 22 to keep local development and deployment on the same runtime line.
- Keep Expo SDK 54 and its compatible React Native package versions.
- Use TanStack Query for mobile server state and native `fetch` for API requests.
- Use Express with Zod validation and a consistent JSON response format.
- Use Prisma with PostgreSQL and keep migrations in source control.
- Run PostgreSQL 17 locally through Docker Compose on host port `5433`.
- Keep development and test databases separate.
- Use deterministic upserts in seed scripts so they can be run repeatedly.
- Keep liveness separate from database readiness.
- Apply migrations before deployment rather than during every application build.
- Add feed functionality in small, independently tested increments.
