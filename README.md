# ISR Marketing Studio

A self-hostable marketing workspace for ISR Solutions, beginning with a **visual-only, local preview** of a content pipeline. Designed for Next.js + TypeScript with a later PostgreSQL-backed, permissioned workflow.

## Run locally

Requires Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Docker / Coolify

The project includes a multi-stage Dockerfile using Next.js standalone output. In Coolify, add a GitHub repository resource, select **Dockerfile** build mode, expose port **3000**, and configure your domain and HTTPS. For a local image build:

```bash
docker build -t isr-marketing-studio .
docker run --rm -p 3000:3000 isr-marketing-studio
```

## Important preview limitations

- The supplied brand mark is an illustrative CSS recreation, not the original ISR logo file.
- Content items and metrics are **sample data**. Drafts created in this preview live only in React state and reset on refresh.
- There are **no** accounts, database connections, social integrations, outbound publishing actions, OpenAI API calls, or n8n workflows yet.
- Do not connect the production LinkedIn API credentials or expose this unauthenticated preview publicly. Add authentication, server-side authorization, durable storage, audit logs and explicit publish approvals before deployment for real users.

## Next milestones

1. Replace illustrative ISR mark with supplied original SVG/PNG brand assets.
2. Add PostgreSQL and Prisma with workspace / user / membership / post / approval / provider-account models.
3. Introduce login and workspace-scoped authorization.
4. Connect LinkedIn OAuth with scopes granted to the developer app, encrypted server-side token storage, and a reviewer approval gate.
5. Add n8n workflow triggers, idempotent scheduling, media storage and analytics.

LinkedIn app access and API product approvals are managed separately in the LinkedIn Developer Portal.
