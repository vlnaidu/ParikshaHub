# Operations runbook

## Local start
`docker compose up --build` starts PostgreSQL, RabbitMQ, Redis, the S3-compatible store, three APIs, two workers and the React UI. API ports: 3001/3002/3003. UI: 5173. RabbitMQ management: 15672. Object-store console: 9001.

## Scale and restart
- Scale scoring workers: `docker compose up -d --scale scoring-worker=3 scoring-worker`.
- Scale admit-card workers: `docker compose up -d --scale admit-card-worker=3 admit-card-worker`.
- Restart one component: `docker compose restart scoring-worker`.
- Kill one worker: `docker compose kill admit-card-worker`; restart it with `docker compose up -d admit-card-worker`.

## Monitoring
Inspect `docker compose ps`, `docker compose logs -f <service>`, RabbitMQ queue depth and `.dlq` queues. The prototype does not yet export Prometheus metrics or distributed traces.

## Capacity notes
No honest production capacity figures are available from this prototype. The included load script is a local smoke test only. Before production, load-test candidate lookup, allocation, admit-card queue throughput, scoring throughput, object storage and notification vendors against representative data and hardware.

## Recovery
PostgreSQL is the source of truth. RabbitMQ durable queues retain unacknowledged messages. Inspect DLQs before replay. Back up PostgreSQL and object storage together. The current object keys are placeholders; no real PDF/image object is written by the workers.
