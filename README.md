# RequestFlow Enterprise — internal operations request hub

A **portfolio prototype** demonstrating the exact kind of work described in the Phoenix Staff **Software Developer I** job: internal business applications, TypeScript/React/Next.js, SQL, JSON REST APIs, workflow automation, testing, and business reporting.

**Core stack:** Next.js App Router, React 19, TypeScript, Node.js, **built-in SQLite** (`node:sqlite`), CSS, Node test runner. The database uses real SQLite with parameterized SQL and WAL mode, not mocked persistence. No cloud credentials required for the local demo.

**Important honesty note:** This repository does not claim live Microsoft/SharePoint/Power Automate integration or business productivity gains. A genuine SharePoint-based automation can be created by following [the Microsoft 365 setup guide](docs/MICROSOFT_365_SETUP.md). The optional HTTP-triggered integration requires additional tenant capabilities and may require premium licensing.

## Quickstart

Requirements: **Node.js 22.13+**, npm; an internet connection during dependency install. Next.js itself supports Node 20.9+ but this project specifically uses `node:sqlite`, requiring 22.13+.

```bash
npm install
npm run seed
npm run dev
# open http://localhost:3000
```

`npm run seed` creates **13 clearly synthetic requests** in `data/requests.sqlite`. It is repeat-safe. If you want a fresh dataset, stop the app, delete the database files from `data/`, and re-run `npm run seed`.

## Features

- **Full-stack web app:** responsive React dashboard with department workload, completion chart, request filtering, search, and detail drawer.
- **Create and process requests:** input validation and explicit review → approve/reject → implement → complete workflow.
- **Relational storage:** SQLite tables for requests, append-only audit events, and an outbox; parameterized queries and indexes.
- **Metrics and SLA monitoring:** total/active/completed, overdue, 3-day risk, and *estimated* hours saved for completed sample requests (never presented as measured business results).
- **Integrations:** CSV export for import into Microsoft Lists and optional outgoing JSON webhook with persisted outbox and bounded exponential backoff.
- **Robust engineering patterns:** server-side validation, API errors, prepared statements, atomic event + audit transactions, health check and no secrets in browser bundles.
- **Testing:** Node's built-in test runner; no extra test framework needed.

## Run tests

```bash
npm test
npm run typecheck  # after npm install
npm run build      # after npm install
```

The 12 included tests cover form validation, date validation, workflow transitions, due-date risk classification, spreadsheet formula injection prevention, SQL filtering, SQLite persistence, audit history, estimated metrics, outbox, and retry logic.

## REST API

| Method | Endpoint | Function |
| --- | --- | --- |
| GET | `/api/requests?status=All&department=All&search=` | Search/filter requests |
| POST | `/api/requests` | Create request |
| GET | `/api/requests/REQ-ID` | Get request |
| PATCH | `/api/requests/REQ-ID` | Transition status |
| GET | `/api/metrics` | Operational indicators |
| GET | `/api/audit` | Audit activity |
| GET | `/api/export` | CSV export |
| GET | `/api/health` | Database health |

Example create request:

```bash
curl -X POST http://localhost:3000/api/requests \
  -H 'Content-Type: application/json' \
  -d '{"title":"Automate team onboarding","description":"Route onboarding access requests for review","requester":"Alex Morgan","department":"HR","type":"Automation","priority":"High","dueDate":"2026-12-15","estimatedHoursSaved":8}'
```

To advance, `PATCH /api/requests/REQ-ID` with `{"status":"In Review","actor":"Demo Reviewer","note":"Ready to review"}`.

## Optional Power Automate webhook

If your tenant provides an HTTP-request trigger, create it in Power Automate and save its **signed URL privately** in `.env.local` (do not commit):

```
POWER_AUTOMATE_WEBHOOK_URL="https://..."
```

Then create/update requests and run:

```bash
npm run dispatch
```

The app queues outgoing events atomically inside SQLite; the dispatch worker sends JSON events and records failed attempts for a later retry. Run `npm run dispatch` again to retry when due, or schedule it outside the app. **The worker does not run automatically.** Any OAuth, signature or tenant-specific authentication rules must be satisfied. Do not use webhook URLs from another organization.

## Microsoft 365 standard-connector demonstration (recommended)

See [docs/MICROSOFT_365_SETUP.md](docs/MICROSOFT_365_SETUP.md). It uses the app's CSV export to establish a **separate SharePoint/Microsoft Lists workflow** using a standard SharePoint trigger and Approvals connector. That is not live two-way sync into RequestFlow: no such claim is made.

## Production limitations

**This is not an enterprise-ready deployment.** It does not include identity verification, authorization/RBAC, row-level data access, CSRF protection for session-based auth, security audit, migrations/versioning, external monitoring, high-availability database, or secrets management. Anyone who can reach the demo server can view and edit its synthetic data. Run locally only until these controls are implemented; don't upload real personal or company data.

## Interview demonstration / resume evidence

See [docs/INTERVIEW_DEMO.md](docs/INTERVIEW_DEMO.md). The included tests are real; **run them yourself** and collect screenshots. You can credibly describe this as a Next.js/TypeScript full-stack SQL application once you install dependencies and successfully run the UI. Add Microsoft Power Automate to your resume only after verifying a real flow execution.
