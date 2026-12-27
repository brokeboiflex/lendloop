# LendLoop

**Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-lending board built with Next.js (App Router), TypeScript, Clerk, Convex, shadcn/ui, and self-hosted n8n workflows.

## Architecture Overview

```
Browser (Next.js App Router + shadcn/ui + Clerk)
   |
   |  Clerk JWT (ConvexProviderWithClerk)
   v
Convex Backend (convex/)
   |-- Public Query: tools:listPublicAvailable (name + category ONLY)
   |-- Authenticated Queries/Mutations: tools, loans, users (RBAC enforced server-side)
   |-- Scheduled Internal Action: webhooks:dispatchRequestNotification
   |       |
   |       |  POST + HMAC-SHA256 (X-LendLoop-Timestamp, X-LendLoop-Signature)
   |       v
   |   n8n (Docker Compose, port 5678)
   |       |-- Workflow 1: Request Notification (verifies HMAC, sends minimal alert)
   |       |-- Workflow 2: Daily Overdue Reminders (09:00 UTC cron -> signed GET -> notify -> signed idempotent POST)
   |       |-- Workflow 3: Error Handler (catches failures, sanitizes context, alerts ops)
   |       |
   |       |  Signed GET /api/n8n/overdue-loans & POST /api/n8n/reminder-status
   +-------+
```

## App Router Structure

- `/` (`app/page.tsx`): Public catalog for signed-out visitors (name and category only with live search) and the full neighborhood browse grid with search and category filtering for signed-in members.
- `/tools/[id]` (`app/tools/[id]/page.tsx`): Dedicated tool detail page with photo, condition, lender badge, borrow request form, and owner/admin management actions.
- `/my-listings` (`app/my-listings/page.tsx`): Manage your listed tools (create, edit, and remove).
- `/requests` (`app/requests/page.tsx`): Track your outgoing borrow requests, dates, and reminder activity.
- `/incoming` (`app/incoming/page.tsx`): Approve or decline borrow requests for your tools and mark returned loans.
- `/admin` (`app/admin/page.tsx`): Admin-only moderation panel to grant/revoke Trusted Lender status and review neighborhood-wide loan activity.

## Features

- **Public view (unauthenticated):** Displays the LendLoop branding, tagline, a "Sign in to lend or borrow" button wired to Clerk, and a strictly data-minimized list of available tools (name and category only, zero owner details).
- **Authenticated experience:**
  - Browse all tools with availability status, condition, description, Trusted Lender badge, and category filtering.
  - Create, edit, and delete your own tool listings.
  - Request to borrow any available neighbor's tool for a specific date range.
  - Approve, decline, and mark loans as returned from "Incoming requests".
  - Track your own borrowing in "My requests" and manage your inventory in "My listings".
  - View recent automation activity per loan (for example, "Overdue reminder sent 2 days ago").
- **Role-Based Access Control (enforced in Convex functions, not only the UI):**
  - `user`: Can create, edit, and delete only their own listings, and act only on borrow requests involving their own tools or their own borrowing.
  - `admin`: Can remove any listing, view all loans across the platform, and grant or revoke the "Trusted Lender" badge on any lender.
- **Automated n8n workflows:**
  - `n8n/workflows/request-notification.json`: Triggered by Convex when a borrow request is created, approved, declined, or marked returned.
  - `n8n/workflows/overdue-reminders.json`: Runs daily at 09:00 UTC, fetches overdue loans from Convex, notifies each borrower, and writes back reminder status idempotently.
  - `n8n/workflows/error-handler.json`: Wired as the error workflow for both operational workflows so failures are sanitized and alerted rather than failing silently.

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Clerk and Convex values:

```bash
cp .env.example .env.local
```

Generate a shared 32-byte HMAC secret for Convex and n8n:

```bash
openssl rand -hex 32
```

Set the same `N8N_WEBHOOK_SECRET`, `CLERK_JWT_ISSUER_DOMAIN`, `N8N_REQUEST_WEBHOOK_URL`, and optional `ADMIN_CLERK_IDS` in both `.env.local` (for Docker/Next.js) and your Convex deployment environment variables (`npx convex env set ...`).

#### Required Environment Variables

| Variable | Where Used | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js | Clerk frontend auth |
| `CLERK_SECRET_KEY` | Next.js | Clerk middleware / server auth |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js | Convex realtime client URL |
| `CONVEX_SITE_URL` | n8n | Convex HTTP router base URL (`*.convex.site`) |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Clerk JWT issuer for `convex/auth.config.ts` |
| `ADMIN_CLERK_IDS` | Convex | Optional comma-separated Clerk user IDs assigned `admin` role |
| `N8N_WEBHOOK_SECRET` | Convex + n8n | Shared HMAC-SHA256 signing secret (both directions) |
| `N8N_REQUEST_WEBHOOK_URL` | Convex | n8n webhook endpoint for request notifications |
| `N8N_ENCRYPTION_KEY` | n8n | Encryption key for n8n credential store |
| `NOTIFICATION_SINK_URL` | n8n | Destination for user notifications (defaults to local mock sink) |
| `ERROR_ALERT_WEBHOOK_URL` | n8n | Destination for workflow failure alerts |
| `NEXT_PUBLIC_DEMO_MODE` | Next.js | Optional `true` flag to preview the UI locally without cloud keys |

### 3. Start n8n and the local notification sink via Docker Compose

```bash
docker compose up -d
```

- n8n UI: `http://localhost:5678`
- Import the three workflow JSON files from `n8n/workflows/` into n8n (they are mounted read-only at `/workflows` inside the container).
- Activate `LendLoop - Workflow Error Handler`, `LendLoop - Request Notification`, and `LendLoop - Daily Overdue Reminders`.
- Inspect mock notifications in real time with:

```bash
docker compose logs -f notification-sink
```

### 4. Start Convex, seed sample data, and run Next.js

```bash
npx convex dev
npx convex run seed:populateNeighborhood
npm run dev
```

`convex/seed.ts` populates 10 sample neighborhood tool listings and an overdue loan event if the database is empty. Open `http://localhost:3000`.

### 5. Run checks and tests

```bash
npm test
npm run typecheck
npm run build
```

`npm test` runs 13 unit tests (`tests/security.test.mjs` and `tests/rbac-and-loans.test.mjs`) covering HMAC-SHA256 signing and replay protection, n8n workflow validation, RBAC authorization rules, strict public projection, and loan state transitions.

## Security and Data-Minimization Decisions

1. **Strict public projection:** `tools:listPublicAvailable` returns only `{ _id, name, category }` for currently available tools. Owner names, user IDs, emails, and descriptions are never queried or serialized for unauthenticated visitors.
2. **Server-enforced RBAC in Convex:** Every mutation and authenticated query calls `requireUser(ctx)` or `requireAdmin(ctx)` inside `convex/lib/rbac.ts`. Admin role assignment is derived exclusively from the verified Clerk JWT claim or the server-side `ADMIN_CLERK_IDS` allowlist, never from client-supplied arguments.
3. **Bidirectional HMAC-SHA256 signing with replay protection:**
   - Convex signs outbound webhooks (`${timestamp}.${rawBody}`) with `N8N_WEBHOOK_SECRET` and attaches `X-LendLoop-Timestamp` and `X-LendLoop-Signature`.
   - n8n verifies the signature using `crypto.timingSafeEqual` and rejects requests outside a 5-minute replay window (`401`).
   - Convex HTTP endpoints (`/api/n8n/overdue-loans` and `/api/n8n/reminder-status`) verify incoming n8n signatures using constant-time comparison and the same 5-minute replay window (`convex/lib/security.ts`).
4. **Zero secrets in code or exported workflows:** Exported JSON files under `n8n/workflows/` reference `$env.*` variables only. No API keys, webhook secrets, or credentials are committed.
5. **Idempotent write-backs:** Every n8n write-back supplies a deterministic `idempotencyKey` (for example, `overdue:<loanId>:<YYYY-MM-DD>`). Convex indexes `automationEvents` by `by_idempotency_key` and returns `{ deduplicated: true }` on retries without duplicating logs or double-incrementing `reminderCount`.
6. **Minimal webhook payloads:** Outbound notifications include only the fields needed to render the message (tool name, loan dates, status, and target recipient). The error handler strips request headers and secrets before forwarding alerts.
7. **Reliability and visible failures:** Every HTTP node in n8n is configured with retries (`maxTries: 3`, backoff delay), and both workflows point `settings.errorWorkflow` to `LendLoop - Workflow Error Handler`.

## What I Would Change for Production

1. **Secret management and key rotation:** Store `N8N_WEBHOOK_SECRET` and `N8N_ENCRYPTION_KEY` in AWS Secrets Manager or KMS, and support dual-secret verification (`N8N_WEBHOOK_SECRET_CURRENT` + `N8N_WEBHOOK_SECRET_PREVIOUS`) for zero-downtime key rotation.
2. **Managed email / notification delivery:** Replace the local Docker notification sink with a transactional email provider (Postmark or AWS SES with SPF/DKIM/DMARC) or Slack/SMS, storing provider API keys in encrypted n8n credentials rather than env vars.
3. **n8n high availability and TLS:** Run n8n behind HTTPS (reverse proxy / ALB) with PostgreSQL as the n8n backing database, Redis queue mode for worker scaling, and restricted ingress (IP allowlist / private VPC or Cloudflare Access) on the n8n editor UI.
4. **Clerk organization/role webhooks:** Sync Clerk user role updates via Clerk Svix-verified webhooks to Convex so admin promotions/revocations take effect immediately without waiting for the next client sync.
5. **Rate limiting and observability:** Add per-user rate limits on borrow requests and listing creation in Convex, forward structured logs and n8n error alerts to Sentry/Datadog, and add automated Playwright E2E tests covering RBAC boundaries.
6. **Audit trail and GDPR retention:** Record actor IDs and timestamps for admin actions (listing removals, Trusted Lender toggles) in an immutable audit log, and define retention/deletion policies for completed loans and user contact info.
