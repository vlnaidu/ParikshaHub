# ParikshaHub — recruitment examination platform prototype

ParikshaHub is a local, Docker Compose-based prototype for a state recruitment examination workflow. It demonstrates candidate registration, draft application creation, idempotent fee payment, payment callback handling, application submission gating, allocation, admit-card jobs, scan ingestion metadata and versioned answer-key rescoring.

> **Scope honesty:** This is an engineering prototype, not a production-ready platform. The backend uses JavaScript and parameterized `pg` queries rather than the requested TypeScript plus Prisma/Drizzle. Services currently share a PostgreSQL database. Object storage, PDF generation, real gateway integration, authentication/role access, statistical normalisation and production-scale load validation are incomplete. Scenario demonstrations use small fixtures.

## Start the complete platform

Prerequisite: Docker Desktop with Docker Compose.

```powershell
docker compose up --build -d
```

Open the candidate portal at **http://localhost:8080**. Nginx is the only published application entry point; backend services, workers, database, broker, cache, simulators and object store communicate on the private Compose network.

To see service status and logs:

```powershell
docker compose ps
docker compose logs -f
```

Stop without deleting database data:

```powershell
docker compose stop
```

Start again:

```powershell
docker compose start
```

Do not use `docker compose down -v` unless you intentionally want to delete the local PostgreSQL and object-store volumes.

## Candidate journey

1. Enter candidate details and select **Save details & continue**.
2. The application service creates a `DRAFT` application. It does not publish the `ApplicationSubmitted` event yet.
3. Select **Pay ₹500 & submit application**. The UI creates an idempotent payment, invokes the local success-callback simulator, and reads payment status back from the payment service.
4. The UI calls `POST /api/applications/:id/submit`. The application service checks for a successful ₹500 payment before changing the application to `SUBMITTED` and publishing `application.submitted`.
5. If payment is not successful, final submission is rejected with HTTP 402.

The portal uses a simulated gateway. **No real money is charged.** The current demo does not implement fee-waiver eligibility.

## Tests and scenario runner

Run unit tests on a host with Node.js 22+ and dependencies installed:

```powershell
npm install
npm test
```

With Docker Compose running, run the scenario runner through the single Nginx entry point:

```powershell
npm run scenarios
```

The runner verifies that an application remains a draft and cannot be submitted before payment, then checks duplicate payment callback handling and the other small-fixture scenarios.

The result lookup smoke test can be run with a candidate UUID:

```powershell
npm run load -- <candidate-uuid>
```

This is a small local smoke test, not a 20-lakh lookup load test.

## Scale or restart workers

```powershell
docker compose up -d --scale scoring-worker=3 scoring-worker
docker compose up -d --scale admit-card-worker=3 admit-card-worker
docker compose restart scoring-worker
docker compose kill admit-card-worker
docker compose up -d admit-card-worker
```

## Service endpoints

All HTTP APIs are routed through Nginx at `http://localhost:8080`.

| API | Endpoint | Purpose |
|---|---|---|
| Application | `POST /api/candidates` | Register candidate |
| Application | `POST /api/applications` | Create draft application |
| Application | `POST /api/applications/:id/submit` | Submit only after successful payment |
| Payment | `POST /api/payments` | Create idempotent fee payment |
| Payment | `POST /api/payments/:id/callback` | Simulated gateway callback |
| Payment | `GET /api/payments/:id` | Verify payment status |
| Examination | `POST /api/centres` | Create exam centre |
| Examination | `POST /api/allocations/run` | Deterministic seat allocation |
| Examination | `POST /api/admit-cards/bulk` | Queue admit-card work |
| Examination | `POST /api/scans/batches/chunk` | Idempotent scan metadata chunk |
| Examination | `POST /api/answer-keys` | Store answer-key version and queue rescoring |
| Examination | `GET /api/results/:candidateId` | Read candidate score |

## Architecture and design notes

- `docs/solution.md` — derived requirements, decisions, scenario status and limitations
- `docs/events.md` — event and queue catalogue
- `docs/operations.md` — operational notes and known gaps
- `docs/openapi.yaml` — API contract

Nginx routes candidate/application requests to the application service, payment requests to the payment service, examination requests to the examination service, and all other browser requests to the React/Vite frontend.

## Demo access and deployment

No authentication is implemented, so there are no role-based demo logins. This repository does not include a public deployment or walkthrough recording. Add actual live and video URLs only after deploying and verifying them.

## Submission checklist

1. Start from a fresh clone with `docker compose up --build -d`.
2. Verify the portal at `http://localhost:8080`.
3. Run `npm test` and `npm run scenarios`; record actual results.
4. Review `docs/solution.md`, `docs/events.md` and `docs/operations.md` for limitations.
5. Never commit real secrets or real candidate personal data.
6. Deploy separately and verify the public URL and walkthrough link in a private browser window before submission.
