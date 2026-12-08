# 6-minute interview demo — RequestFlow

## Business problem and architecture (0:00–0:40)

"A business team needs one place to submit internal requests, route approvals, and watch SLA risk. I built a full-stack Next.js/TypeScript app with a SQLite database, REST APIs, dashboards, and audit logs. The sample data is synthetic."

Architecture: React client → Next.js route handlers → prepared SQLite queries → requests + audit_events + outbox tables. A standalone dispatcher can deliver queued JSON events to an authorized Power Automate HTTP trigger.

## Live demo steps

1. **Dashboard (0:40–1:20):** Explain active/completed/at-risk metrics and workload bars. Explain that *estimated hours saved* is not a measured business result.
2. **Request creation (1:20–2:10):** Add an Automation request with due date and priority; show how backend validation rejects invalid input.
3. **Workflow (2:10–3:10):** Open the request, move New → In Review → Approved → In Progress → Completed; show that attempting to skip a step is rejected. For a second request, demonstrate rejection.
4. **Audit history & SQL (3:10–4:00):** Open Analytics. Point to append-only audit records and prepared statements. Mention transactional audit + outbox events.
5. **CSV integration (4:00–4:40):** Export a CSV to demonstrate data integration with Microsoft Lists; if your Microsoft flow has actually run, show a SharePoint list approval and its successful run history.
6. **Tests (4:40–5:30):** Run `npm test`, show the passing tests, discuss date validation, state transitions, SQL safety and CSV injection protection.
7. **Tradeoffs (5:30–6:00):** Explain why SQLite was appropriate for a local prototype, and what auth, security, monitoring, migrations, and deployment changes are required before production.

## Measurable engineering results you may state after verifying

- 12 automated tests passed for workflow/business logic and SQL store, **as confirmed in this build environment**.
- Seeded 13 synthetic requests across six departments (demonstration data only).
- Query metrics are deterministic totals derived from SQLite records (not external business KPIs).
- The architecture supports event retries and audit history; don't claim real-world throughput or user adoption without a separate measured test.

## Resume bullet (only after you actually run the app)

**RequestFlow — Internal Business Automation Portal | Next.js, TypeScript, React, SQLite, Power Automate (optional)**

- Built a full-stack request management portal using Next.js/React, TypeScript, SQLite, and REST APIs with approval workflows, SLA risk tracking, searchable dashboards, and CSV reporting.
- Implemented atomic audit/outbox writes, parameterized SQL, validation, and retryable integration events; passed 12 automated tests covering workflows, security edge cases, and data consistency.

**If and only if you successfully execute the Microsoft flow:**
- Configured a SharePoint List and Power Automate approval flow that routes new requests for review and writes approved/rejected outcomes back to SharePoint; verified with run history.

Do not claim the Next.js/SQLite app automatically synchronizes with the SharePoint list unless you build and test that integration separately.

## Interview tradeoffs to discuss

- Why use a state machine instead of arbitrary status updates? To preserve business approval rules and auditability.
- Why outbox? Atomic persistence of events; webhook delivery can be retried after failures instead of dropping events.
- Why parameterized SQL? Avoid concatenating untrusted input into queries.
- Why not production-ready? Demo deliberately has no identity/RBAC and uses local SQLite. Add auth, SSO, RBAC, secrets management, deployment, observability and integration tests before deployment to a corporate environment.
