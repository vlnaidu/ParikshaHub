# ParikshaHub — solution and engineering decisions

## Executive summary
This repository is a runnable local engineering prototype for the ParikshaHub recruitment-exam lifecycle. It focuses on three independently started HTTP services, RabbitMQ-backed background workers, PostgreSQL persistence, Redis availability, an S3-compatible local object-store service, simulators, a small React console, automated core tests and an integration scenario runner.

## Requirements derived from the brief
- Candidate identity and exam application are separate records; one candidate cannot submit twice for the same exam.
- A new application is created as `DRAFT`. It cannot become `SUBMITTED` until the application service verifies a successful ₹500 payment. The submission event is emitted only after that transition.
- The candidate UI presents registration, payment and final submission as one guided journey; payment is not a separate navigation tab.
- The ₹500 fee is represented in paise. A client idempotency key prevents duplicate payment creation; callback IDs and payment status protect against duplicate success callbacks.
- Centre capacity is enforced per centre and shift. Allocation sorts by application time then stable candidate ID, uses district preferences and checks accessibility capacity.
- Admit-card work is asynchronous and keyed by candidate. A worker restart causes unacknowledged RabbitMQ messages to be redelivered; the database has one logical card row per candidate.
- Scan batches accept chunks and de-duplicate sheet IDs. A batch is marked ready after the expected count is present.
- Answer keys are immutable-by-version records. A new version emits a re-score event; score rows retain key and normalisation version metadata.
- The prototype uses event queues for service-to-worker communication. Each worker has a dead-letter queue.

## Architecture

```mermaid
flowchart LR
  UI[React + Vite] --> NX[Nginx :8080]
  NX --> AS[Application Service :3001]
  NX --> PS[Payment Service :3002]
  NX --> ES[Examination Service :3003]
  AS --> PG[(PostgreSQL)]
  PS --> PG
  ES --> PG
  AS --> MQ[RabbitMQ]
  PS --> MQ
  ES --> MQ
  MQ --> AW[Admit Card Worker]
  MQ --> SW[Scoring Worker]
  AW --> PG
  SW --> PG
  ES --> S3[S3-compatible object store]
  AS --> R[(Redis)]
```

### Service boundaries
- Application Service owns candidate and application APIs.
- Payment Service owns payment initiation and gateway callback processing.
- Examination Service owns centres, allocations, admit-card requests, scan ingestion, answer keys and result reads.
- Admit Card Worker and Scoring Worker consume durable queues independently and can be scaled separately.

**Prototype limitation:** the current migration places tables in one PostgreSQL database and services use a shared `pg` connection helper. The code follows logical ownership but does not enforce separate database credentials/schemas. The brief's strict service-owned database boundary is therefore not fully met yet.

## Key decisions
- RabbitMQ was selected for durable work queues, acknowledgements, consumer prefetch and independent worker scaling. Failed messages route to per-queue `.dlq` queues.
- PostgreSQL is the source of truth for uniqueness constraints and transactional records.
- Redis is provisioned for future cache/read-model use; current result API reads PostgreSQL directly.
- S3-compatible storage is provisioned. The current admit-card worker writes an object-key placeholder; it does not yet render or upload PDF bytes. Scan image storage is represented by object keys.
- JavaScript ES modules are used, per implementation constraints. **Assessment deviation:** the brief mandates TypeScript for backend services. This project uses JavaScript and does not claim TypeScript compliance.
- The prototype uses parameterized SQL through `pg` rather than Prisma/Drizzle. The assessment explicitly requests Prisma or Drizzle; this is a known deviation to resolve before final submission.

## Candidate payment-to-submission flow

The portal creates a candidate, creates an application with explicit `DRAFT` status, starts an idempotent ₹500 payment, simulates a gateway callback, reads the payment status back, and calls `POST /api/applications/:id/submit`. The application service checks the payment record before changing the application to `SUBMITTED` and publishing `application.submitted`. A submission attempt before payment returns HTTP 402. This uses the existing shared PostgreSQL database and is a prototype-level payment gate, not a cross-service transactional workflow.

The portal uses a simulated gateway only; no real money is charged. Fee-waiver eligibility and waiver approval are not implemented.

## Scenario status
| Scenario | Prototype coverage | Important limitation |
|---|---|---|
| 1 Payment callback duplicated/late | Callback IDs are unique; payment success is idempotent; integration runner sends duplicate callback | No real gateway status-query reconciliation; “one hour late” is not time-simulated |
| 2 Deterministic allocation | Deterministic algorithm, per-shift capacity and accessibility counters | Scenario runner uses a tiny fixture, not 9 lakh records; no production-scale benchmark |
| 4 Admit-card worker restart | Durable queue, manual ack, DB idempotency, one card row per candidate | No 9-lakh bulk generator or real PDF/S3 upload; worker-kill demonstration must be run manually |
| 7 Resumable/duplicate scan upload | Chunk endpoint and unique external sheet IDs | Images are referenced by object key; upload bytes and multipart resume are not implemented |
| 10 Revised answer key | Versioned keys, queued re-score, answer-key and normalisation version on score | Simplified normalisation; no full shift-statistics recomputation or candidate-facing change explanation |

## Invariants and limitations
- Unique constraints protect candidate email, candidate+exam, payment idempotency key, callback ID, allocation seat and sheet external ID.
- Allocation is deterministic for identical inputs and stable sort keys.
- Score records retain source sheet, answer-key version and normalisation version.
- No production-grade authentication/authorization, QR signing, result publication gate, department signature, outbox relay, distributed tracing, privacy hardening or 9-lakh performance proof is included.
- `processed_messages` is an idempotency ledger, but the prototype worker's multi-statement scoring flow is not a full transactional inbox/outbox implementation.

## AI use and verification
AI assistance was used to scaffold code and documentation. Before submission, run `npm test`, start the compose stack from a clean volume, run `npm run scenarios`, inspect the generated API responses and review every file. Do not claim any scenario passes beyond what you personally ran and observed.
