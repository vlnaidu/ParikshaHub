CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS candidates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), full_name text NOT NULL, email text NOT NULL UNIQUE,
 phone text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), candidate_id uuid NOT NULL REFERENCES candidates(id),
 exam_code text NOT NULL, status text NOT NULL DEFAULT 'SUBMITTED', created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(candidate_id, exam_code)
);
CREATE TABLE IF NOT EXISTS payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), application_id uuid NOT NULL REFERENCES applications(id),
 amount_paise integer NOT NULL, status text NOT NULL DEFAULT 'PENDING', gateway_reference text UNIQUE,
 idempotency_key text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payment_callbacks (
 callback_id text PRIMARY KEY, payment_id uuid NOT NULL REFERENCES payments(id), received_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS centres (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text NOT NULL UNIQUE, district text NOT NULL,
 capacity integer NOT NULL CHECK(capacity > 0), ground_floor_seats integer NOT NULL DEFAULT 0,
 scribe_seats integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS allocations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), candidate_id uuid NOT NULL REFERENCES candidates(id),
 application_id uuid NOT NULL UNIQUE REFERENCES applications(id), centre_id uuid NOT NULL REFERENCES centres(id),
 shift_no integer NOT NULL CHECK(shift_no BETWEEN 1 AND 3), seat_no integer NOT NULL,
 ground_floor boolean NOT NULL DEFAULT false, scribe boolean NOT NULL DEFAULT false,
 allocation_run text NOT NULL, UNIQUE(centre_id, shift_no, seat_no), UNIQUE(candidate_id)
);
CREATE TABLE IF NOT EXISTS admit_cards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), candidate_id uuid NOT NULL UNIQUE REFERENCES candidates(id),
 status text NOT NULL DEFAULT 'QUEUED', object_key text, version integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS scan_batches (
 batch_id text PRIMARY KEY, status text NOT NULL DEFAULT 'RECEIVED', expected_count integer NOT NULL,
 received_count integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS answer_sheets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), external_sheet_id text NOT NULL UNIQUE,
 candidate_id uuid NOT NULL REFERENCES candidates(id), batch_id text NOT NULL REFERENCES scan_batches(batch_id),
 image_key text NOT NULL, answers jsonb NOT NULL DEFAULT '{}', status text NOT NULL DEFAULT 'RECEIVED', raw_marks numeric(8,2),
 answer_key_version integer, normalisation_version integer
);
CREATE TABLE IF NOT EXISTS answer_keys (
 version integer PRIMARY KEY, key_data jsonb NOT NULL, dropped_questions integer[] NOT NULL DEFAULT '{}',
 published_at timestamptz NOT NULL DEFAULT now(), reason text
);
CREATE TABLE IF NOT EXISTS scores (
 sheet_id uuid PRIMARY KEY REFERENCES answer_sheets(id), raw_marks numeric(8,2) NOT NULL,
 normalised_marks numeric(8,2), answer_key_version integer NOT NULL,
 normalisation_version integer NOT NULL, scored_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS outbox (
 id bigserial PRIMARY KEY, event_type text NOT NULL, event_version integer NOT NULL DEFAULT 1,
 payload jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_outbox_unpublished ON outbox(id) WHERE published_at IS NULL;
CREATE TABLE IF NOT EXISTS processed_messages (
 consumer text NOT NULL, message_id text NOT NULL, processed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(consumer, message_id)
);
CREATE TABLE IF NOT EXISTS notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), candidate_id uuid NOT NULL REFERENCES candidates(id),
 channel text NOT NULL, notification_type text NOT NULL, status text NOT NULL DEFAULT 'SENT',
 idempotency_key text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now()
);
