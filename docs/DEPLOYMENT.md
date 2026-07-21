# Deployment guide

This guide deploys the assessment using:

- Supabase Postgres for the hosted database
- Render for the Express API
- EAS Build for a shareable Android APK

The mobile app communicates only with the Express API. It does not expose database credentials or use Supabase-generated CRUD endpoints.

## Deployed review environment

| Resource | URL |
|---|---|
| Hosted API | https://expert-listing-api.onrender.com/api |
| API readiness | https://expert-listing-api.onrender.com/api/health/ready |
| EAS Android build | https://expo.dev/accounts/msquare123/projects/expert-listing-assessment/builds/2903dfab-ea34-4b39-a81d-f4248e86eadb |
| Direct APK | https://expo.dev/artifacts/eas/jr2ekvSvmoXQtg6PHiGPgCcCRdxlk3NPWZAVLMentJc.apk |

The final APK was tested with Metro, the local API, Docker, and local PostgreSQL stopped.

## 1. Preflight

From the repository root:

```bash
nvm use
npm ci
npm run release:check
```

Confirm the local mobile app still loads all three feeds, likes, comments, sidebar data, and filtered pagination before deploying.

## 2. Create the Supabase database

1. Create a free Supabase project.
2. Open **Connect** in the Supabase dashboard.
3. Copy a Supavisor **session mode** connection string on port `5432`.
4. Add conservative Prisma query parameters if they are not already included:

```text
?sslmode=require&connection_limit=3&pool_timeout=10
```

Store the URL in your shell without committing it:

```bash
export SUPABASE_DATABASE_URL='postgresql://...'
```

For this assessment, the same session-pooler URL can be used for both `DATABASE_URL` and `DIRECT_URL`.

Apply the checked-in migrations from the repository root:

```bash
DATABASE_URL="$SUPABASE_DATABASE_URL" \
DIRECT_URL="$SUPABASE_DATABASE_URL" \
npm run db:deploy
```

Seed the hosted database once:

```bash
cd server
DATABASE_URL="$SUPABASE_DATABASE_URL" \
DIRECT_URL="$SUPABASE_DATABASE_URL" \
NODE_ENV=production \
npx tsx prisma/seed.ts
cd ..
```

Do not run the seed automatically on every API deployment. It is deterministic, but deployment should not mutate application data unnecessarily.

## 3. Deploy the API to Render

The root `render.yaml` defines the Node web service.

1. Push the release-ready branch to GitHub.
2. In Render, create a new Blueprint from the repository.
3. Supply the variables marked `sync: false`:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Supabase session-pooler URL |
| `DIRECT_URL` | Supabase session-pooler URL |
| `PUBLIC_BASE_URL` | Final Render origin, for example `https://expert-listing-api.onrender.com` |

The Blueprint supplies the remaining non-secret values.

After Render creates the service, verify its exact public origin. If it differs from the value supplied for `PUBLIC_BASE_URL`, update that variable in the Render dashboard and redeploy.

Render must report the health check as healthy at:

```text
/api/health/ready
```

Set a shell variable for the deployed service:

```bash
export API_ORIGIN='https://your-service.onrender.com'
export API_BASE_URL="$API_ORIGIN/api"
```

Verify the health endpoints:

```bash
curl -i "$API_BASE_URL/health/live"
curl -i "$API_BASE_URL/health/ready"
```

Run the read-only hosted smoke test:

```bash
API_BASE_URL="$API_BASE_URL" npm run smoke:api
```

Run the mutation smoke test once after the hosted environment is ready:

```bash
API_BASE_URL="$API_BASE_URL" npm run smoke:api -- --mutations
```

Mutation mode creates one demo comment and verifies idempotent like and unlike operations while restoring the viewer’s original like state. Remove the test comment afterward if you want the hosted database to match the original seed exactly.

## 4. Configure EAS Build

From the `mobile` directory:

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init
```

`eas init` adds the project identifier to the Expo configuration. Keep that generated project identifier and commit it in the final release commit.

Create the public mobile variables in the EAS `preview` environment:

```bash
npx eas-cli@latest env:create \
  --name EXPO_PUBLIC_API_URL \
  --value "$API_BASE_URL" \
  --environment preview \
  --visibility plaintext

npx eas-cli@latest env:create \
  --name EXPO_PUBLIC_DEMO_USER_ID \
  --value '00000000-0000-4000-8000-000000000001' \
  --environment preview \
  --visibility plaintext
```

These variables are intentionally public because they are embedded in the mobile bundle. They contain no database credentials or server secrets.

Create the Android review build:

```bash
npx eas-cli@latest build --platform android --profile preview
```

The `preview` profile produces an internally distributed APK. Open the generated URL on a second Android device or emulator and install the app before sharing it with the reviewer.

Return to the repository root:

```bash
cd ..
```

## 5. Verify the hosted mobile build

Test the installed APK on a clean device/network:

1. Open Property, General, and Request feeds.
2. Scroll into the second cursor page.
3. Like an unliked post, unlike it again, and refresh after each action.
4. Open comments and add a comment.
5. Open the right-side sidebar.
6. Apply a location and listing-status filter.
7. Clear the filters.
8. Confirm images load from the Render origin.
9. Confirm the app remains usable after the Render service has been idle and needs to wake.

## 6. Capture review evidence

Add final assets to:

```text
docs/screenshots/
docs/recording/
```

Recommended screenshots:

- Property feed
- General feed
- Request feed
- open sidebar and filters
- comments modal
- filtered empty state or an applied-filter feed

Recommended recording length: 60–120 seconds.

Show:

- switching feed types
- cursor loading
- optimistic like
- viewing and adding a comment
- opening the sidebar
- applying and clearing filters

## 7. Final repository update

Before submission:

1. Add the hosted API and APK links to the README review-links table.
2. Add screenshots and the recording link/file.
3. Run:

```bash
npm run release:check
API_BASE_URL="$API_BASE_URL" npm run smoke:api
```

4. Test the README setup steps from a fresh clone or a new directory.
5. Commit the deployment-generated Expo project identifier and final documentation.
