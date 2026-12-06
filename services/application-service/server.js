import 'dotenv/config';
import { createApp, start } from '../../src/http.js';
import { query, healthDb } from '../../src/db.js';
import { publish } from '../../src/broker.js';

const app = createApp();

app.get('/health/db', async (_req, res) => {
  try {
    await healthDb();
    res.json({ status: 'healthy', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'unhealthy', database: 'disconnected' });
  }
});

app.post('/api/candidates', async (req, res) => {
  const { fullName, email, phone } = req.body || {};
  if (typeof fullName !== 'string' || !fullName.trim() ||
      typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Valid full name and email are required'
    });
  }

  try {
    const result = await query(
      `INSERT INTO candidates(full_name, email, phone)
       VALUES($1, $2, $3)
       RETURNING id, full_name AS "fullName", email, phone, created_at AS "createdAt"`,
      [fullName.trim(), email.trim().toLowerCase(), phone?.trim() || null]
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'EMAIL_EXISTS',
        message: 'This email is already registered. Please use another email.'
      });
    }
    throw error;
  }
});

// Create a draft first. It is not submitted and no submission event is emitted
// until the payment service has confirmed the examination fee.
app.post('/api/applications', async (req, res) => {
  const { candidateId, examCode } = req.body || {};
  if (!candidateId || !examCode) {
    return res.status(400).json({ error: 'candidateId and examCode required' });
  }

  try {
    const result = await query(
      `INSERT INTO applications(candidate_id, exam_code, status)
       VALUES($1, $2, 'DRAFT')
       RETURNING id, candidate_id AS "candidateId", exam_code AS "examCode", status`,
      [candidateId, examCode]
    );
    return res.status(201).json({ data: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'APPLICATION_ALREADY_EXISTS',
        message: 'An application already exists for this examination.'
      });
    }
    if (error.code === '23503') {
      return res.status(404).json({ error: 'CANDIDATE_NOT_FOUND' });
    }
    throw error;
  }
});

// Final submission is gated by a successful ₹500 payment.
app.post('/api/applications/:id/submit', async (req, res) => {
  const applicationId = req.params.id;
  try {
    const application = await query(
      `SELECT id, candidate_id AS "candidateId", exam_code AS "examCode", status
       FROM applications WHERE id = $1`,
      [applicationId]
    );
    if (!application.rowCount) {
      return res.status(404).json({ error: 'APPLICATION_NOT_FOUND' });
    }

    const current = application.rows[0];
    if (current.status === 'SUBMITTED') {
      return res.json({ data: current, alreadySubmitted: true });
    }

    const payment = await query(
      `SELECT id FROM payments
       WHERE application_id = $1 AND status = 'SUCCESS' AND amount_paise >= 50000
       ORDER BY created_at DESC LIMIT 1`,
      [applicationId]
    );
    if (!payment.rowCount) {
      return res.status(402).json({
        error: 'PAYMENT_REQUIRED',
        message: 'A successful examination fee payment of ₹500 is required before submission.'
      });
    }

    const updated = await query(
      `UPDATE applications SET status = 'SUBMITTED'
       WHERE id = $1 AND status = 'DRAFT'
       RETURNING id, candidate_id AS "candidateId", exam_code AS "examCode", status`,
      [applicationId]
    );

    const submitted = updated.rows[0] || current;
    if (updated.rowCount) {
      await publish('application.submitted', {
        eventType: 'ApplicationSubmitted',
        applicationId: submitted.id,
        candidateId: submitted.candidateId,
        examCode: submitted.examCode
      });
    }
    return res.json({ data: submitted });
  } catch (error) {
    throw error;
  }
});

app.get('/api/candidates/:id', async (req, res) => {
  const result = await query(
    `SELECT id, full_name AS "fullName", email, phone
     FROM candidates WHERE id = $1`,
    [req.params.id]
  );
  if (!result.rowCount) return res.status(404).json({ error: 'NOT_FOUND' });
  return res.json({ data: result.rows[0] });
});

start(app, 3001);
