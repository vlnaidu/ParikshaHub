# Submission notes — ParikshaHub

## Included
- React/Vite candidate portal served through Nginx.
- Application, payment and examination HTTP services.
- PostgreSQL migration, RabbitMQ, Redis and S3-compatible local object-store services in Docker Compose.
- Admit-card and scoring workers; vendor simulators.
- Six automated core tests and an integration scenario runner.
- README, solution/design notes, events catalogue, OpenAPI contract and operations notes.

## Verification performed
- `npm test`: 6 tests passed, 0 failed.
- These are focused unit-level invariant checks, not full production-scale or 9-lakh-candidate performance evidence.
- The integration scenario runner requires the Compose stack to be running and should be executed by the submitter before recording.

## Important limitations — disclose these
- Backend is JavaScript with parameterized `pg` queries, not TypeScript + Prisma/Drizzle.
- Services share one PostgreSQL database; strict per-service database ownership is not implemented.
- Payment is simulated; no real gateway, reconciliation, refunds or waiver workflow.
- Admit-card PDF rendering/upload is incomplete; scan ingestion stores metadata/object-key references, not resumable binary uploads.
- Result normalisation and answer-key re-scoring are simplified; no full shift-statistics recalculation.
- Authentication, role-based access, QR signing, result publication controls, production privacy hardening and 9-lakh load proof are not implemented.
- This archive does not provide a public deployment URL or a recorded walkthrough.

## Before sending
1. Start the stack from a clean clone with `docker compose up --build -d`.
2. Open `http://localhost:8080` and complete the candidate journey.
3. Run `npm test` and `npm run scenarios`; report only results you personally observe.
4. Record the walkthrough using `docs/3-minute-walkthrough.md`.
5. Push this project to a public GitHub repository and verify the URL in a private/incognito browser.
6. Deploy only if you can verify the live URL; do not invent or submit a placeholder URL.
7. Complete the employer's form with your resume PDF, actual repository URL, actual deployment URL if available, actual video URL, and written answers.
