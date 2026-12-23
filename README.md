# Alter Ego · All-in-one dashboard

Next.js App Router, TypeScript, React, and Supabase. Both designs use the same links, tasks, notes, and Google account.

- `/` — Google sign-in and Old / New dashboard chooser.
- `/dashboard/old` — original cream-and-navy sidebar dashboard.
- `/dashboard/new` — redesigned Today, Directory, Search, and weekly Planner.
- `/auth/callback` — Google OAuth / Supabase PKCE callback.

## Run locally or over the network

```bash
npm ci
cp .env.example .env.local
# Add Supabase values to .env.local, or leave them unset for local preview.
npm run dev
```

The dev server binds to **0.0.0.0:3000**, not just localhost. Open `http://localhost:3000` or `http://YOUR_SERVER_IP:3000` from another device. Local interface addresses are explicitly allowed for development assets; for a tunnel hostname, set `ALLOWED_DEV_ORIGINS=your-tunnel.example.com`. Allow inbound TCP 3000 in your server/cloud firewall if necessary. Do not expose the development server as a permanent production deployment. For production, use Vercel or `npm run build && npm start` behind HTTPS.

Without Supabase configuration, both dashboards work in a clearly labeled preview: sample calendar events, sample links, and browser-local links/tasks/notes. Preview data is not automatically imported into a signed-in account. Signed-in workspaces start empty and use Supabase instead. No existing dashboard data is migrated by this repository.

## Supabase setup

1. Create a Supabase project.
2. Run **`supabase/schema.sql`** in its SQL Editor. This creates private, owner-scoped `notes` and `links` tables plus the private `statements` PDF bucket and storage policies.
3. In Project Settings → API, copy the project URL and **publishable key** (a legacy public anon key also works as this value).
4. Set:
   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
   ```
5. In Authentication → URL Configuration:
   - Set Site URL to your deployed HTTPS URL.
   - Add `http://localhost:3000/auth/callback` and `https://YOUR_DOMAIN/auth/callback` to Redirect URLs.
   - For network development, also add `http://YOUR_SERVER_IP:3000/auth/callback`.
   - Add explicitly trusted Vercel preview callback URLs if you want OAuth on previews.
   - Callback URLs include an optional `?view=old` or `?view=new`; Supabase matches redirects without the query string. If your project applies stricter redirect matching, add both complete callback URLs as well.

**Never put a service-role/secret key in a `NEXT_PUBLIC_` variable.** The browser uses the public key and row-level security; the app does not need elevated keys.

## Google sign-in and Calendar

1. In Google Cloud Console, create/select a project and enable **Google Calendar API**.
2. Configure the Google Auth Platform / OAuth consent screen. Add your email as a test user while the app is in Testing.
3. Add scopes `openid`, `email`, `profile`, and `https://www.googleapis.com/auth/calendar.readonly`.
4. Create an OAuth client of type **Web application**.
5. Add this **Google authorized redirect URI** (this is the Supabase URL, not the Next.js callback):
   ```text
   https://YOUR_PROJECT.supabase.co/auth/v1/callback
   ```
6. In Supabase Authentication → Sign In / Providers → Google, enable Google and enter that OAuth client ID and client secret. Keep the secret in Supabase, never in this repository or browser environment.
7. Sign in from the landing page. Google consent requests read-only Calendar access. After consent, Supabase returns to `/auth/callback` and then the selected dashboard.

Calendar integration reads events from the signed-in user's **primary calendar**, including recurring-event instances and multi-day events, with month/week navigation and per-day views. Times use the browser's time zone. It cannot create, edit, or delete Google events.

Google access tokens expire independently from Supabase login. The app does not store Google refresh tokens or implement background refresh: **Connect / Reconnect Google Calendar** obtains fresh consent when needed. A Supabase session can remain signed in while Calendar needs reconnection. Local Disconnect drops the token from the mounted dashboard; it does not revoke Google authorization. To fully revoke permission, use Google Account → Security → Third-party connections (or sign out and revoke access).

Google may require OAuth app verification for public use of Calendar scopes. OAuth cannot be tested end-to-end without a configured Google Cloud project, Supabase provider, and authorized test account.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Framework preset: **Next.js**. Root directory: repository root. Node.js: **22.x or newer**.
3. Use defaults: install `npm ci`, build `npm run build`, output managed by Next.js. Do not configure a static export; the OAuth callback requires a server route.
4. Add both `NEXT_PUBLIC_SUPABASE_*` variables to the appropriate Vercel environments.
5. Deploy. Set Supabase Site URL and Redirect URLs to the resulting Vercel/custom HTTPS domain as described above.
6. Redeploy after changing public environment variables; they are embedded at build time.

A build also succeeds without credentials (preview mode). Secrets are not required at build time. No custom Vercel adapter, server, or paid service is needed for the UI.

## Functionality and boundaries

- Links are categorized across all 29 original categories and shared between old/new views.
- Today: quick-access links, selected-day Google events, tasks, daily notes, open-link history for the current dashboard session.
- Directory: six grouped sections, category filtering, resource links, add links.
- Search: links, all saved tasks and notes; filter tabs for resource types. Documents/contacts are not indexed yet.
- Planner: weekly navigation, per-day events/tasks/notes, open Google Calendar.
- Notes/tasks can be added, completed, and deleted. Preview changes save to this browser; authenticated changes save under the account in Supabase.
- PDF statements up to 20 MB are stored privately in Supabase. **Transaction extraction and document indexing are not implemented.**
- Assistant and messaging-provider integrations are not configured; their controls explain their status rather than pretending to connect.
- Switching designs does not change accounts or duplicate data.

## Checks

```bash
npm run typecheck
npm run build
npm start
```

Browser regression checks (run in preview mode without Supabase credentials):

```bash
npx playwright install chromium
npm test
```

The 11 checks cover both dashboards, the chooser, shared links/tasks/notes, search, weekly/monthly navigation, desktop runtime errors, and mobile horizontal overflow. For a production-build test run:

```bash
npm run build
TEST_BASE_URL=http://127.0.0.1:3001 TEST_WEB_SERVER_COMMAND='npm start -- --port 3001' npm test
```

Google OAuth, actual Calendar responses, and Supabase policy enforcement must also be tested against your configured project before production use.
