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

## Feed-data foundation

- Keep the first post-bootstrap increment data-only; `GET /posts` remains independently testable.
- Restrict post types to `PROPERTY`, `GENERAL`, and `REQUEST`.
- Use `(postId, userId)` as the `Like` primary key so duplicate likes are impossible at the database layer.
- Add cursor-supporting indexes beginning with post type, creation time, and ID.
- Use stable UUIDs and a persisted seed-time anchor so repeated seeds preserve ordering and relative timestamps.
- Update only deterministic seed records; do not delete unrelated developer-created rows during a normal seed run.
- Store property media metadata separately from image bytes and serve optimized static demo assets through the API origin.

## Posts API

- Use opaque keyset pagination based on `createdAt DESC, id DESC`; offset pagination is intentionally avoided.
- Fetch `limit + 1` rows to determine `hasNextPage` without a separate count query.
- Apply all feed filters in PostgreSQL; free-text filter values use exact, case-insensitive matching.
- Treat `x-user-id` as optional for the demo and fall back to the configured demo user.
- Select viewer like state with the feed query while using `_count` for authoritative like and comment totals.
- Convert stored image and avatar paths into absolute API URLs in response mappers so the mobile client never constructs deployment-specific URLs.

## Mobile feed vertical slice

- Request only `PROPERTY` posts in the first mobile slice and use a five-item page size.
- Use TanStack Query `useInfiniteQuery` with the opaque cursor returned by the API.
- Validate runtime API responses with Zod before storing them in the query cache.
- Keep the first feed presentation intentionally basic; final Figma styling, tabs, real media, likes, comments, and sidebar filters remain separate increments.
- Keep the bootstrap diagnostic available at `/diagnostic` during development.

## Idempotent like toggling and optimistic mobile feedback

- Use the composite `(postId, userId)` key with Prisma `upsert` so repeated like requests remain safe.
- Check post and user existence, perform the upsert, and read the authoritative like count in one transaction.
- Apply optimistic updates to every cached posts query containing the affected post.
- Replace the optimistic count with the server response on success and restore all captured cache snapshots on failure.
- Add an idempotent `DELETE /posts/:id/like` route so the same database constraint supports a complete like/unlike toggle.
- Optimistically apply the requested target state, then replace it with the authoritative server state or restore all cache snapshots on failure.

## Comments API

- Return comments in stable chronological order using `createdAt ASC, id ASC`.
- Distinguish a missing post from an existing post with no comments.
- Bound comment reads to 1–100 records, with 50 as the assessment-scale default; pagination is deferred until needed.
- Trim and validate comment bodies to 1–500 characters and use the configured demo user when `x-user-id` is omitted.
- Check post and user existence, create the comment, and read the authoritative count within one transaction.
- Keep this increment backend-only; the mobile modal, composer, and cache updates remain a separate independently verifiable slice.

## Mobile comments flow

- Use each feed card's comment count as the entry point to an Expo Router modal for that post.
- Cache comments independently by post ID and preserve the server's chronological ordering.
- Trim submissions in the UI, enforce the API's 500-character limit, preserve the draft on failure, and clear it only after success.
- Append the created comment from the response and write the authoritative comment count into every cached posts query containing the post.
- Use React Native keyboard avoidance and existing Expo-compatible primitives instead of adding a bottom-sheet or form dependency.

## Feed type tabs

- Expose all three assessment-required feed types: `PROPERTY`, `GENERAL`, and `REQUEST`.
- Keep Property as the initial tab because the product and supplied design are property-focused.
- Give each type an independent TanStack Query key so cached pages, cursors, and posts cannot mix across tabs.
- Remount the list when the active type changes to reset its scroll position while preserving server-state cache entries.
- Derive loading, error, empty, and pagination copy from the active feed type.
- Keep final card variants and sidebar filters in later increments so tab behaviour remains independently verifiable.


## Sidebar discovery API

- Expose one `GET /api/sidebar` endpoint so the mobile drawer does not assemble discovery data through several unrelated calls.
- Rank Trending Locations and Top Communities in PostgreSQL by post count, limiting each section to five records.
- Fetch only a bounded set of recent Request candidates, then rank them by authoritative likes plus comments with stable timestamp and ID tie-breakers.
- Derive filter options from current post data, remove nulls and duplicates, and return alphabetically sorted values with listing statuses in a deliberate product order.
- Keep the endpoint viewer-independent because its content is shared discovery data.
- Keep this increment backend-only; the drawer, draft/applied filter state, and filtered feed queries remain the next independently verifiable mobile slice.

## Mobile sidebar and feed filtering

- Open the assessment sidebar from the top-right menu and present it as a right-aligned modal drawer using React Native primitives, avoiding another navigation dependency.
- Fetch Trending Locations, Hot Requests, Top Communities, and filter options through one cached `GET /api/sidebar` query when the drawer is opened.
- Keep draft filter choices inside the drawer and leave the visible feed unchanged until Apply is pressed.
- Use single-select values for location, community, listing status, and property type to keep the three-day assessment interaction clear and the API contract simple.
- Include normalized filters in both the posts request and the TanStack Query key so each filter combination owns independent cursor pages.
- Reset the visible list position when filters change while preserving previously fetched query caches for fast return.
- Treat Hot Requests as navigation shortcuts: switch to the Request feed and apply the request's location/community context.
- Make Clear remove all applied filters, close the drawer, and return the active feed to its unfiltered first page.


## Figma mobile application shell

- Extend the single supplied Figma feed frame with a dedicated header component, horizontal people row, fixed bottom navigation, and floating create action.
- Keep Property, General, and Request as feed-content selectors above the posts; the Figma bottom navigation remains the application-level Feed, Search, List, Notification, and Profile navigation.
- Mark only Feed as active and expose the other destinations as intentionally unavailable assessment placeholders rather than building unrequested screens.
- Keep the floating create action visual because listing creation is explicitly outside the assessment scope.
- Use lightweight text-based symbols instead of adding another native or font dependency; detailed icon matching can be revisited only if final visual review proves it necessary.
- Keep the shell independent from media loading; the following increment replaces initials with cached image assets without changing navigation behaviour.


## Feed media and avatar assets

- Commit a small optimized WebP set derived from the supplied assessment design reference so local, hosted, and recorded demos use deterministic media without third-party image-host risk.
- Serve `/images` from Express and use production cache headers only in production; development remains immediately refreshable.
- Store only relative media paths in PostgreSQL. Development responses use the incoming request host so Android emulator URLs remain reachable, while production maps them against the configured `PUBLIC_BASE_URL`.
- Use `expo-image` with memory/disk caching, a short transition, `recyclingKey`, and dimensions supplied by the API to avoid feed-card layout jumps.
- Reuse one avatar component for story, post, and comment contexts, retaining a deterministic initial fallback when an image is missing or fails.
- Cycle four feed-sized property assets through the deterministic Property records instead of committing twelve duplicate files.

## Feed-card visual polish

- Extract the post card from the feed screen so Property, General, and Request presentation can evolve without coupling it to pagination state.
- Align post content beneath the author copy, matching the supplied reference while preserving a compact author avatar column.
- Use the existing Expo vector-icon dependency for recognizable engagement and metadata affordances instead of text glyph approximations.
- Keep share, save, and overflow controls visible for design fidelity but disabled and clearly described as outside the assessment scope.
- Derive relative time from the API timestamp and keep status colors semantic: green for rent, blue for sale, and amber for requests.
- Preserve the required like and comment behavior exactly; visual polish must not trigger whole-feed refetches or alter optimistic cache semantics.

## Release readiness and reviewer handoff

- Stop feature expansion after the required feed, likes, comments, tabs, sidebar filters, media, and visual card hierarchy pass locally.
- Treat deployment, reproducible setup, reviewer guidance, and backup evidence as the final assessment increment rather than adding unrequested real-time infrastructure.
- Use Render's database-backed readiness path for deploy health checks and require linked CI checks to pass before automatic deployment.
- Prompt for database and public-origin values through Render Blueprint `sync: false` fields instead of committing credentials.
- Use EAS environment groups for the public mobile API URL and demo user ID; no database or server secret is embedded in the app.
- Provide an Android internal-distribution APK because it gives the reviewer an installable URL without requiring Play Store publication.
- Keep the hosted smoke test read-only by default. Enable mutation mode deliberately because it adds one comment to the hosted demo database.
- Freeze advanced Socket.IO/replay work. The README documents how it would be added without presenting it as completed scope.
