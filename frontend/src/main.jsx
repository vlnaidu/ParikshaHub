import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const APP = '';
const PAY = '';
const EXAM = '';
const EXAM_CODE = 'STATE-RECRUIT-2026';

async function request(url, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || data.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function App() {
  const [section, setSection] = useState('apply');
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: 'info', text: 'Welcome. Start your examination application below.' });
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: ''
  });
  const [candidate, setCandidate] = useState(null);
  const [application, setApplication] = useState(null);
  const [payment, setPayment] = useState(null);
  const [examResults, setExamResults] = useState(null);

  const updateForm = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function registerAndCreateDraft(event) {
    event.preventDefault();
    setBusy(true);
    setNotice({ type: 'info', text: 'Registering your details and preparing your application…' });
    try {
      const candidateResponse = await request(`${APP}/api/candidates`, form);
      const newCandidate = candidateResponse.data;
      setCandidate(newCandidate);

      const applicationResponse = await request(`${APP}/api/applications`, {
        candidateId: newCandidate.id,
        examCode: EXAM_CODE
      });
      setApplication(applicationResponse.data);
      setStep(2);
      setNotice({ type: 'success', text: 'Your details are saved. Review the fee and continue to payment.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function payAndSubmit() {
    if (!application?.id) return;
    setBusy(true);
    setNotice({ type: 'info', text: 'Connecting to the demonstration payment gateway…' });
    try {
      const paymentResponse = await request(`${PAY}/api/payments`, {
        applicationId: application.id,
        idempotencyKey: `candidate-fee-${application.id}`,
        amountPaise: 50000
      });
      const newPayment = paymentResponse.data;
      setPayment(newPayment);

      // The local gateway simulator sends a success callback. No real money is charged.
      await request(`${PAY}/api/payments/${newPayment.id}/callback`, {
        callbackId: `portal-callback-${newPayment.id}`,
        gatewayReference: `DEMO-${newPayment.id}`,
        status: 'SUCCESS'
      });

      const verified = await request(`${PAY}/api/payments/${newPayment.id}`);
      setPayment(verified.data);
      if (verified.data.status !== 'SUCCESS') {
        throw new Error('Payment is not confirmed yet. Please check payment status before retrying.');
      }

      setNotice({ type: 'info', text: 'Payment confirmed. Submitting your examination application…' });
      const submitted = await request(`${APP}/api/applications/${application.id}/submit`, {});
      setApplication(submitted.data);
      setStep(3);
      setNotice({ type: 'success', text: 'Application submitted successfully. Keep your application number for future reference.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function checkResults() {
    if (!candidate?.id) {
      setNotice({ type: 'error', text: 'Register or load a candidate before checking results.' });
      return;
    }
    setBusy(true);
    try {
      const response = await request(`${EXAM}/api/results/${candidate.id}`);
      setExamResults(response.data);
      setNotice({ type: 'success', text: 'Result records loaded.' });
    } catch (error) {
      setNotice({ type: 'error', text: error.message });
      setExamResults(null);
    } finally {
      setBusy(false);
    }
  }

  function startNewApplication() {
    setStep(1);
    setCandidate(null);
    setApplication(null);
    setPayment(null);
    setForm({ fullName: '', email: '', phone: '' });
    setNotice({ type: 'info', text: 'Enter your details to begin a new demo application.' });
    setSection('apply');
  }

  return (
    <main className="portal">
      <header className="site-header">
        <div className="brand">PH</div>
        <div className="brand-copy">
          <h1>ParikshaHub</h1>
          <p>State Recruitment Examination Board</p>
        </div>
        <div className="header-right">
          <span className="secure-label"><span className="secure-dot" /> DEMO PORTAL</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">CANDIDATE SERVICES</p>
          <h2>Your next opportunity<br />starts here.</h2>
          <p>Apply for the State Recruitment Examination through a simple, guided process.</p>
          <button className="hero-button" onClick={() => setSection('apply')}>Start your application <span>→</span></button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-art-card">
            <div className="art-check">✓</div>
            <strong>One guided process</strong>
            <span>Register · Pay · Submit</span>
          </div>
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
        </div>
      </section>

      <nav className="portal-nav" aria-label="Candidate navigation">
        <button className={section === 'apply' ? 'nav-active' : ''} onClick={() => setSection('apply')}>Apply for exam</button>
        <button className={section === 'application' ? 'nav-active' : ''} onClick={() => setSection('application')}>My application</button>
        <button className={section === 'results' ? 'nav-active' : ''} onClick={() => setSection('results')}>Examination results</button>
      </nav>

      {section === 'apply' && (
        <section className="content-grid">
          <div className="main-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow dark">APPLICATION FORM</p>
                <h3>Apply for the examination</h3>
                <p className="muted">Complete each step to submit your application.</p>
              </div>
              <span className="exam-chip">2026 Recruitment</span>
            </div>

            <div className="stepper">
              {[
                ['1', 'Your details'],
                ['2', 'Fee payment'],
                ['3', 'Confirmation']
              ].map(([number, label], index) => (
                <div className={`step-item ${step >= index + 1 ? 'step-done' : ''}`} key={number}>
                  <span className="step-number">{step > index + 1 ? '✓' : number}</span>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            {step === 1 && (
              <form className="candidate-form" onSubmit={registerAndCreateDraft}>
                <h4>Personal information</h4>
                <p className="muted">Enter your details as they should appear in your examination records.</p>
                <label>
                  Full name <span className="required">*</span>
                  <input name="fullName" value={form.fullName} onChange={updateForm} placeholder="Enter your full name" required minLength={2} />
                </label>
                <div className="form-row">
                  <label>
                    Email address <span className="required">*</span>
                    <input name="email" type="email" value={form.email} onChange={updateForm} placeholder="you@example.com" required />
                  </label>
                  <label>
                    Mobile number
                    <input name="phone" type="tel" value={form.phone} onChange={updateForm} placeholder="10-digit mobile number" pattern="[0-9+() -]{8,15}" />
                  </label>
                </div>
                <div className="form-note"><span>i</span> Your information is used to create your candidate profile for this demonstration.</div>
                <button className="primary-button" type="submit" disabled={busy}>
                  {busy ? 'Please wait…' : 'Save details & continue'} <span>→</span>
                </button>
              </form>
            )}

            {step === 2 && (
              <div className="payment-step">
                <div className="success-inline"><span>✓</span><div><strong>Candidate details saved</strong><small>Your application draft is ready for payment.</small></div></div>
                <h4>Examination fee</h4>
                <p className="muted">Review the fee details before proceeding to the demonstration gateway.</p>
                <div className="fee-card">
                  <div><span>State Recruitment Examination</span><small>Application fee</small></div>
                  <strong>₹500.00</strong>
                </div>
                <div className="fee-total"><span>Total payable</span><strong>₹500.00</strong></div>
                <div className="gateway-note">
                  <span className="gateway-icon">▣</span>
                  <div><strong>Secure demo payment</strong><small>This assessment uses a simulated payment gateway. No real money will be charged.</small></div>
                </div>
                <div className="button-row">
                  <button className="secondary-button" onClick={() => setStep(1)} disabled={busy}>Back to details</button>
                  <button className="primary-button" onClick={payAndSubmit} disabled={busy}>
                    {busy ? 'Processing payment…' : 'Pay ₹500 & submit application'} <span>→</span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="confirmation">
                <div className="confirmation-icon">✓</div>
                <p className="eyebrow dark">APPLICATION RECEIVED</p>
                <h3>You're successfully registered!</h3>
                <p className="muted">Your payment has been confirmed and your application has been submitted.</p>
                <div className="confirmation-details">
                  <div><span>Application number</span><code>{application?.id}</code></div>
                  <div><span>Payment status</span><strong className="status-success">Paid · ₹500</strong></div>
                  <div><span>Application status</span><strong className="status-success">Submitted</strong></div>
                </div>
                <button className="secondary-button" onClick={() => setSection('application')}>View application details</button>
              </div>
            )}
          </div>

          <aside className="side-card">
            <h4>Application information</h4>
            <div className="info-row"><span className="info-icon">▤</span><div><strong>Examination</strong><small>State Recruitment Examination</small></div></div>
            <div className="info-row"><span className="info-icon">₹</span><div><strong>Application fee</strong><small>₹500 for eligible paid applications</small></div></div>
            <div className="info-row"><span className="info-icon">◷</span><div><strong>Payment confirmation</strong><small>Application submits only after payment verification.</small></div></div>
            <div className="help-box"><strong>Need help?</strong><p>Complete the steps in order. Your application is not submitted until payment is confirmed.</p></div>
          </aside>
        </section>
      )}

      {section === 'application' && (
        <section className="main-card standalone-card">
          <div className="section-heading"><div><p className="eyebrow dark">CANDIDATE ACCOUNT</p><h3>My application</h3><p className="muted">Review your current application and payment details.</p></div></div>
          {candidate && application ? (
            <div className="application-summary">
              <div className="summary-row"><span>Candidate name</span><strong>{candidate.fullName}</strong></div>
              <div className="summary-row"><span>Email address</span><strong>{candidate.email}</strong></div>
              <div className="summary-row"><span>Examination</span><strong>{application.examCode}</strong></div>
              <div className="summary-row"><span>Application ID</span><code>{application.id}</code></div>
              <div className="summary-row"><span>Application status</span><strong className={application.status === 'SUBMITTED' ? 'status-success' : 'status-pending'}>{application.status}</strong></div>
              <div className="summary-row"><span>Payment status</span><strong className={payment?.status === 'SUCCESS' ? 'status-success' : 'status-pending'}>{payment?.status || 'Not initiated'}</strong></div>
            </div>
          ) : <div className="empty-state"><div>▤</div><h4>No application to display</h4><p>Start an application to see your candidate and payment details here.</p><button className="primary-button" onClick={startNewApplication}>Start application <span>→</span></button></div>}
        </section>
      )}

      {section === 'results' && (
        <section className="main-card standalone-card">
          <div className="section-heading"><div><p className="eyebrow dark">EXAMINATION SERVICES</p><h3>Examination results</h3><p className="muted">Check available result records for your candidate profile.</p></div></div>
          {!candidate ? (
            <div className="empty-state"><div>▣</div><h4>Candidate profile required</h4><p>Register first to check the result records associated with your profile.</p><button className="primary-button" onClick={startNewApplication}>Register candidate <span>→</span></button></div>
          ) : (
            <>
              <div className="info-banner">Checking results for <strong>{candidate.fullName}</strong></div>
              <button className="primary-button" onClick={checkResults} disabled={busy}>{busy ? 'Checking…' : 'Check result records'} <span>→</span></button>
              {examResults && <pre className="result-json">{JSON.stringify(examResults, null, 2)}</pre>}
            </>
          )}
        </section>
      )}

      <div className={`notice notice-${notice.type}`} role="status">
        <span className="notice-symbol">{notice.type === 'success' ? '✓' : notice.type === 'error' ? '!' : 'i'}</span>
        <span>{notice.text}</span>
      </div>

      <footer className="site-footer">
        <span>© 2026 ParikshaHub · Examination services demonstration</span>
        <span>Demo environment · No real payments</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
