# Event catalogue
All messages are JSON with `messageId` (UUID), `version: 1`, `eventType`, and domain fields. Queues are durable. Consumers acknowledge after successful processing; failures are routed to `<queue>.dlq`.

| Queue | Producer | Consumer | Payload fields | Idempotency |
|---|---|---|---|---|
| `application.submitted` | Application Service | Future payment orchestration | applicationId, candidateId, examCode | messageId |
| `payment.succeeded` | Payment Service | Future application/payment projection | paymentId, applicationId | paymentId + messageId |
| `admit-card.generate` | Examination Service | Admit Card Worker | candidateId | one admit_cards row per candidate + messageId |
| `scan.batch.ready` | Examination Service | Scoring Worker | batchId | external_sheet_id + messageId |
| `scoring.rescore` | Examination Service | Scoring Worker | answerKeyVersion | messageId + sheet score upsert |

## Retry and dead-letter behavior
Consumers use manual acknowledgements and `prefetch(1)`. Unacknowledged work is eligible for redelivery after a worker/channel restart. Handler failures are rejected without requeue and sent to the queue-specific DLQ for inspection. A production implementation should add bounded delayed retries with exponential backoff and an operator-controlled replay action.
