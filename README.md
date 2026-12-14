# ISR Marketing Studio

A local, single-operator workspace for planning LinkedIn posts. The dashboard, status counts, calendar and JSON export use the saved posts in PostgreSQL. The workspace starts empty. Select **Use launch template** to draft the first post.

## Run locally

Use Node.js 22+ and npm. On macOS or Linux, put PostgreSQL's `initdb`, `postgres` and `pg_ctl` on PATH. Use the same PostgreSQL major version when reopening an existing cluster.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The development script starts a project-specific PostgreSQL cluster under `.studio-db/` with a private Unix socket and peer authentication. It creates the `studio_posts` table on first use. Keep the data directory private and backed up. Git and Docker exclude it.

**Before disconnecting the drive**, stop Next.js with Ctrl+C and run `npm run db:stop`. PostgreSQL runs independently of Next.js.

To use an existing dedicated database instead, set `DATABASE_URL` in `.env.local`. The app needs permission to create and update its table. When this variable is set, the scripts leave the database lifecycle to you.

## Work with posts

1. Save a draft with a title, optional topic and caption. Add a caption before sending it for review.
2. Open the post to approve it or request changes with a note. Return approved posts to draft for editing. A new review is then required.
3. Schedule an approved post in South African time (UTC+2). The calendar orders posts by planned time. Unschedule a post to change its date.
4. Copy the caption and publish manually on LinkedIn. Check the confirmation and mark it published. No external account is connected and the app never posts automatically.
5. Archive drafts or published posts. Filter by Archived to restore one as a draft. Settings exports the current post data and activity history as JSON.

Refresh to pick up changes from another tab. A stale edit is rejected instead of overwriting a newer version.

## Verification

Run `npm run test:workflow` against the running local dev server on port 3000. It creates and removes its own temporary post in the private cluster. Stop the dev server before building because both commands use `.next/`.

```sh
npm run lint
npm run typecheck
npm run build
```

## Deployment limits

Keep this on a trusted local machine. Anyone who can access the app locally can read and change posts. Review decisions are self-managed. There are no individual accounts, access roles or independent reviewer checks.

The production API defaults to disabled. For an isolated local production smoke test, start the local cluster first with `npm run predev` and use `npm start`. This launcher binds the standalone server to 127.0.0.1 and enables the local API. The Dockerfile builds a standalone server and requires a separately managed database at runtime. Do not expose it publicly.

Before shared deployment, add sign-in, workspace membership, reviewer permissions, backups and migrations. LinkedIn OAuth, media uploads, automatic publishing and engagement metrics remain future integrations.
