import { useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  CreditCard,
  FileCheck2,
  FileText,
  Info,
  LockKeyhole,
  ReceiptText,
  Upload,
} from 'lucide-react'
import PortalLayout from '../../components/PortalLayout.jsx'

const APPLICATION_FEE = 750

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function downloadTextFile(filename, content) {
  const file = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function AuthScreen({ onRegister, onSignIn, authError }) {
  const [mode, setMode] = useState('register')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const credentials = { email: email.trim().toLowerCase(), password }
      if (mode === 'register') {
        await onRegister({
          ...credentials,
          name: name.trim(),
          phone: phone.trim(),
        })
      } else {
        await onSignIn(credentials)
      }
    } catch (submitError) {
      setError(submitError.message || 'Unable to authenticate.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PortalLayout profile={null}>
      <main className="auth-page">
        <section className="auth-intro">
          <span className="eyebrow"><LockKeyhole size={14} /> APPLICANT ACCESS</span>
          <h1>Your credentials,<br />verified with care.</h1>
          <p>
            Apply for certificate genuineness verification, follow each step,
            and receive your final result online.
          </p>
          <div className="auth-points">
            <span><Check size={16} /> Secure application tracking</span>
            <span><Check size={16} /> Payment receipt in one place</span>
            <span><Check size={16} /> Downloadable final result</span>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="access-heading">
          <div className="auth-card-heading">
            <span className="section-icon"><BadgeCheck size={20} /></span>
            <div>
              <p className="eyebrow">WELCOME TO THE PORTAL</p>
              <h2 id="access-heading">
                {mode === 'register' ? 'Create applicant account' : 'Sign in'}
              </h2>
            </div>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Applicant access">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'selected' : ''}
              onClick={() => {
                setMode('register')
                setError('')
                setPassword('')
              }}
            >
              Register
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'selected' : ''}
              onClick={() => {
                setMode('login')
                setError('')
                setPassword('')
              }}
            >
              Login
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <label className="field">
                  <span>Full name</span>
                  <input
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </label>
                <label className="field">
                  <span>Mobile number</span>
                  <input
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 98765 43210"
                    required
                  />
                </label>
              </>
            )}
            <label className="field">
              <span>Email address</span>
              <input
                autoComplete="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={72}
                required
              />
            </label>
            {(error || authError) && (
              <p className="form-error" role="alert">{error || authError}</p>
            )}
            <button className="button button-primary button-wide" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Continue to portal'}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="demo-notice">
            <Info size={15} />
            Passwords are stored as secure hashes; the session uses an HTTP-only cookie.
          </p>
        </section>
      </main>
    </PortalLayout>
  )
}

function WorkflowProgress({ application }) {
  const steps = [
    {
      title: 'Application',
      description: application ? 'Details submitted' : 'Complete your application',
      complete: Boolean(application),
      active: !application,
    },
    {
      title: 'Online payment',
      description: application?.paymentStatus === 'paid' ? 'Payment confirmed' : 'Pay the application fee',
      complete: application?.paymentStatus === 'paid',
      active: Boolean(application) && application.paymentStatus !== 'paid',
    },
    {
      title: 'Receipt',
      description: application?.receiptNumber ? 'Receipt generated' : 'Generated after payment',
      complete: Boolean(application?.receiptNumber),
    },
    {
      title: 'Staff verification',
      description: application?.verificationStatus === 'verified' ? 'Documents verified' : 'Manual document review',
      complete: application?.verificationStatus === 'verified',
      active: application?.paymentStatus === 'paid' && application.verificationStatus !== 'verified',
    },
    {
      title: 'Final decision',
      description: !application
        ? 'Available after verification'
        : application.decisionStatus === 'pending'
          ? 'Awaiting final decision'
          : application.decisionStatus === 'approved' ? 'Application approved' : 'Application not approved',
      complete: application?.decisionStatus !== 'pending' && Boolean(application),
      active: application?.verificationStatus === 'verified' && application.decisionStatus === 'pending',
    },
    {
      title: 'Download result',
      description: !application || application.decisionStatus === 'pending'
        ? 'Available after decision'
        : 'Your result is ready',
      complete: application?.decisionStatus !== 'pending' && Boolean(application),
    },
  ]

  return (
    <section className="workflow-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">YOUR APPLICATION JOURNEY</p>
          <h2>Track each step</h2>
        </div>
        <span className="step-count">
          {application ? `${steps.filter((step) => step.complete).length} / 6` : '0 / 6'}
          <span>steps</span>
        </span>
      </div>
      <ol className="workflow-list">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className={`workflow-step ${step.complete ? 'is-complete' : ''} ${step.active ? 'is-active' : ''}`}
          >
            <span className="step-marker" aria-hidden="true">
              {step.complete ? <Check size={15} /> : <span>{String(index + 1).padStart(2, '0')}</span>}
            </span>
            <div className="step-copy">
              <strong>{step.title}</strong>
              <span>{step.description}</span>
            </div>
            {step.active && <span className="step-current">Current</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}

function ApplicationForm({ profile, onSubmit }) {
  const [form, setForm] = useState({
    certificateType: '',
    certificateNumber: '',
    institution: '',
    purpose: '',
    certificateFile: '',
    identityFile: '',
  })

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function updateFile(event) {
    const { name, files } = event.target
    const file = files?.[0]
    if (file) setForm((current) => ({ ...current, [name]: file.name }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      ...form,
      applicantName: profile.name,
      applicantEmail: profile.email,
      applicantPhone: profile.phone,
    })
  }

  return (
    <section className="content-card" id="application-form">
      <div className="card-heading">
        <div>
          <p className="eyebrow">STEP 01 · APPLICATION</p>
          <h2>Apply for verification</h2>
          <p className="card-subtitle">Enter the certificate details and attach the required documents.</p>
        </div>
        <span className="section-icon"><FileCheck2 size={20} /></span>
      </div>
      <form className="application-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            <span>Applicant name</span>
            <input value={profile.name} readOnly />
          </label>
          <label className="field">
            <span>Email address</span>
            <input value={profile.email} readOnly />
          </label>
          <label className="field">
            <span>Certificate type</span>
            <select name="certificateType" value={form.certificateType} onChange={updateField} required>
              <option value="">Select a certificate</option>
              <option>Degree certificate</option>
              <option>Diploma certificate</option>
              <option>Mark sheet</option>
              <option>Other</option>
            </select>
          </label>
          <label className="field">
            <span>Certificate / register number</span>
            <input
              name="certificateNumber"
              value={form.certificateNumber}
              onChange={updateField}
              placeholder="e.g. PU2024XXXX"
              required
            />
          </label>
          <label className="field">
            <span>College / institution</span>
            <input
              name="institution"
              value={form.institution}
              onChange={updateField}
              placeholder="Name of institution"
              required
            />
          </label>
          <label className="field">
            <span>Purpose of verification</span>
            <select name="purpose" value={form.purpose} onChange={updateField} required>
              <option value="">Select a purpose</option>
              <option>Employment</option>
              <option>Higher education</option>
              <option>Immigration</option>
              <option>Other</option>
            </select>
          </label>
        </div>

        <div className="upload-grid">
          {[
            { name: 'certificateFile', title: 'Certificate copy', hint: 'PDF, JPG or PNG · required' },
            { name: 'identityFile', title: 'Identity proof', hint: 'PDF, JPG or PNG · required' },
          ].map((item) => (
            <label className="upload-box" key={item.name}>
              <input
                type="file"
                name={item.name}
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={updateFile}
                required
              />
              <span className="upload-icon"><Upload size={19} /></span>
              <span className="upload-copy">
                <strong>{item.title}</strong>
                <span>{form[item.name] || item.hint}</span>
              </span>
              <span className="upload-action">{form[item.name] ? 'Change' : 'Browse'}</span>
            </label>
          ))}
        </div>
        <div className="form-footer">
          <p className="demo-notice"><Info size={15} />Demo uploads save file names only; files are not sent to a server.</p>
          <button className="button button-primary" type="submit">
            Submit application <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </section>
  )
}

function ApplicationSummary({ application }) {
  return (
    <section className="content-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">APPLICATION SUBMITTED</p>
          <h2>Application details</h2>
        </div>
        <span className="status-pill status-blue"><CheckCircle2 size={14} /> Submitted</span>
      </div>
      <div className="application-number">
        <span>Application number</span>
        <strong>{application.applicationNumber}</strong>
      </div>
      <dl className="details-grid">
        <div><dt>Applicant</dt><dd>{application.applicantName}</dd></div>
        <div><dt>Certificate type</dt><dd>{application.certificateType}</dd></div>
        <div><dt>Certificate number</dt><dd>{application.certificateNumber}</dd></div>
        <div><dt>Institution</dt><dd>{application.institution}</dd></div>
        <div><dt>Purpose</dt><dd>{application.purpose}</dd></div>
        <div><dt>Submitted</dt><dd>{formatDate(application.submittedAt)}</dd></div>
      </dl>
      <div className="document-list">
        <span className="detail-label">Attached documents</span>
        <span><FileText size={16} />{application.certificateFile}</span>
        <span><FileText size={16} />{application.identityFile}</span>
      </div>
    </section>
  )
}

function PaymentCard({ onPay }) {
  return (
    <section className="payment-card">
      <div className="payment-copy">
        <span className="payment-icon"><CreditCard size={21} /></span>
        <div>
          <p className="eyebrow">STEP 02 · ONLINE PAYMENT</p>
          <h2>Application fee</h2>
          <p>Complete the demo payment to send your application for staff review.</p>
        </div>
      </div>
      <div className="payment-action">
        <strong className="fee-amount">₹{APPLICATION_FEE.toLocaleString('en-IN')}</strong>
        <button className="button button-primary" type="button" onClick={onPay}>
          Pay fee <ArrowRight size={17} />
        </button>
        <span className="demo-label"><LockKeyhole size={13} /> Simulated payment</span>
      </div>
    </section>
  )
}

function ReceiptCard({ application, onDownload }) {
  return (
    <section className="receipt-card">
      <div className="receipt-icon"><ReceiptText size={20} /></div>
      <div className="receipt-copy">
        <p className="eyebrow">STEP 03 · PAYMENT CONFIRMED</p>
        <h2>Receipt generated</h2>
        <p><span>Receipt no.</span> <strong>{application.receiptNumber}</strong></p>
        <p><span>Paid on</span> <strong>{formatDate(application.paidAt)}</strong></p>
      </div>
      <button className="button button-secondary" type="button" onClick={onDownload}>
        <ArrowDownToLine size={17} /> Download receipt
      </button>
    </section>
  )
}

function FinalResult({ application, onDownload }) {
  if (application.decisionStatus === 'pending') {
    return (
      <section className="result-pending">
        <span className="pending-icon"><Clock3 size={19} /></span>
        <div>
          <p className="eyebrow">FINAL DECISION</p>
          <h2>{application.verificationStatus === 'verified' ? 'Under final review' : 'Awaiting staff verification'}</h2>
          <p>Your result will be available here once staff completes the review.</p>
        </div>
      </section>
    )
  }

  const approved = application.decisionStatus === 'approved'
  return (
    <section className={`result-card ${approved ? 'result-approved' : 'result-rejected'}`}>
      <span className="result-icon">{approved ? <CheckCircle2 size={22} /> : <Circle size={22} />}</span>
      <div className="result-copy">
        <p className="eyebrow">STEP 05 · FINAL DECISION</p>
        <h2>{approved ? 'Genuineness verified' : 'Application not approved'}</h2>
        <p>
          {approved
            ? 'The university has approved the genuineness of the submitted credential.'
            : 'The university was unable to approve the submitted credential.'}
        </p>
        <span className="result-date">Decision issued {formatDate(application.decidedAt)}</span>
      </div>
      <button className="button button-primary" type="button" onClick={onDownload}>
        <ArrowDownToLine size={17} /> Download result
      </button>
    </section>
  )
}

function ApplicantDashboard({
  profile,
  application,
  authError,
  onSignOut,
  onSubmitApplication,
  onPay,
}) {
  function downloadReceipt() {
    downloadTextFile(
      `${application.receiptNumber}.txt`,
      [
        'PERIYAR UNIVERSITY',
        'Certificate Genuineness Portal - Payment Receipt',
        '',
        `Receipt number: ${application.receiptNumber}`,
        `Application number: ${application.applicationNumber}`,
        `Applicant: ${application.applicantName}`,
        `Email: ${application.applicantEmail}`,
        `Amount paid: INR ${APPLICATION_FEE}`,
        `Payment date: ${formatDate(application.paidAt)}`,
        '',
        'Demo receipt: payment was simulated and no money was collected.',
      ].join('\n'),
    )
  }

  function downloadResult() {
    downloadTextFile(
      `${application.applicationNumber}-result.txt`,
      [
        'PERIYAR UNIVERSITY',
        'Certificate Genuineness Verification - Final Result',
        '',
        `Application number: ${application.applicationNumber}`,
        `Applicant: ${application.applicantName}`,
        `Certificate type: ${application.certificateType}`,
        `Certificate number: ${application.certificateNumber}`,
        `Institution: ${application.institution}`,
        `Decision: ${application.decisionStatus === 'approved' ? 'GENUINENESS VERIFIED' : 'NOT APPROVED'}`,
        `Decision date: ${formatDate(application.decidedAt)}`,
        '',
        'This is a demo result generated by the frontend prototype.',
      ].join('\n'),
    )
  }

  return (
    <PortalLayout profile={profile} onSignOut={onSignOut}>
      <main className="page-container">
        <section className="welcome-banner">
          <div>
            <p className="eyebrow">APPLICANT WORKSPACE</p>
            <h1>Good day, {profile.name.split(' ')[0]}.</h1>
            <p>Apply for certificate verification and follow your request through to the final result.</p>
          </div>
          <div className="banner-seal" aria-hidden="true">
            <LandmarkMark />
          </div>
        </section>
        {authError && <p className="form-error" role="alert">{authError}</p>}

        <div className="dashboard-grid">
          <div className="dashboard-main">
            <WorkflowProgress application={application} />
            {application ? (
              <>
                <ApplicationSummary application={application} />
                {application.paymentStatus === 'unpaid' && <PaymentCard onPay={onPay} />}
                {application.paymentStatus === 'paid' && (
                  <ReceiptCard application={application} onDownload={downloadReceipt} />
                )}
                <FinalResult application={application} onDownload={downloadResult} />
              </>
            ) : (
              <ApplicationForm profile={profile} onSubmit={onSubmitApplication} />
            )}
          </div>

          <aside className="dashboard-aside">
            <section className="aside-card status-summary">
              <p className="eyebrow">APPLICATION STATUS</p>
              <span className={`status-illustration ${application ? 'has-application' : ''}`}>
                {application ? <FileCheck2 size={24} /> : <FileText size={24} />}
              </span>
              <h2>{application ? application.applicationNumber : 'Ready when you are'}</h2>
              <p>
                {application
                  ? 'Your application progress is saved in this browser.'
                  : 'Complete the application form to begin your verification request.'}
              </p>
              {!application && (
                <a className="text-link" href="#application-form">
                  Start application <ArrowRight size={15} />
                </a>
              )}
            </section>
            <section className="aside-card help-card">
              <span className="help-icon"><Info size={17} /></span>
              <div>
                <h3>Before you apply</h3>
                <p>Keep a clear copy of your certificate and a valid identity document ready.</p>
              </div>
            </section>
            <div className="prototype-note">
              <Info size={15} />
              <p>Prototype only. Payment, uploads, and account access are simulated; no data is sent to the university.</p>
            </div>
          </aside>
        </div>
      </main>
    </PortalLayout>
  )
}

function LandmarkMark() {
  return <span className="mark-lines" aria-hidden="true"><i /><i /><i /></span>
}

function ApplicantPortal(props) {
  if (props.authLoading) {
    return (
      <PortalLayout profile={null}>
        <main className="auth-page">
          <section className="auth-card" aria-live="polite">
            <p className="eyebrow">APPLICANT ACCESS</p>
            <h2>Checking your session…</h2>
          </section>
        </main>
      </PortalLayout>
    )
  }

  if (!props.profile) {
    return (
      <AuthScreen
        onRegister={props.onRegister}
        onSignIn={props.onSignIn}
        authError={props.authError}
      />
    )
  }

  return <ApplicantDashboard {...props} />
}

export default ApplicantPortal
