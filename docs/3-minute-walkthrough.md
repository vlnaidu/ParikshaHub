# 3-minute walkthrough recording script

Record the actual running application. Do not claim features that are not visible or tested. Keep the recording under three minutes.

## 0:00–0:20 — Context
“ParikshaHub is a recruitment examination workflow prototype. I focused on the payment-to-submission invariant and demonstrated allocation, background admit-card processing, scan de-duplication and answer-key versioning.”

## 0:20–1:10 — Candidate payment journey
1. Open the candidate portal.
2. Enter demo candidate details and save.
3. Point out that the application is created as DRAFT.
4. Explain that submission before payment is rejected (HTTP 402).
5. Use the simulated ₹500 payment flow, show payment status verification and final SUBMITTED status.
6. State clearly that the gateway is simulated and no real payment is taken.

## 1:10–2:15 — Engineering scenarios
1. Show `npm test` output and six passing core tests.
2. Run `npm run scenarios` against the running Compose stack.
3. Point out duplicate callback, deterministic allocation, queued admit-card job, duplicate scan-sheet handling and versioned answer-key event.
4. Show the independent worker services in `docker compose ps`.

## 2:15–3:00 — Architecture and trade-offs
1. Briefly show the architecture diagram in `docs/solution.md`.
2. Explain PostgreSQL for durable state, RabbitMQ for background work, Redis as provisioned infrastructure, and Nginx as the single local entry point.
3. Disclose current limitations: JavaScript rather than TypeScript, shared PostgreSQL rather than isolated service databases, simulated payment, small fixtures, and incomplete production security/deployment. Present these as documented next steps, not completed features.
