import { useState } from 'react'
import {
  ArrowDownToLine,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  Info,
  LockKeyhole,
  Upload,
} from 'lucide-react'
import PortalLayout from '../../components/PortalLayout.jsx'

const MAX_FILE_SIZE = 20 * 1024 * 1024
const CURRENT_YEAR = new Date().getFullYear()

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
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

function WorkflowProgress({ latestApplication }) {
  const submitted = Boolean(latestApplication)
  const steps = [
    {
      title: 'Application',
      description: submitted ? 'Submitted for verification' : 'Complete your application',
      complete: submitted,
      active: !submitted,
    },
    {
      title: 'Payment & acknowledgement',
      description: submitted ? 'Next phase' : 'Available after submission',
      complete: false,
      active: false,
    },
    {
      title: 'Manual verification',
      description: 'Reviewed by university staff',
      complete: false,
      active: false,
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
          {submitted ? '1 / 3' : '0 / 3'}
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

function createInitialForm(profile) {
  return {
    applicantType: 'individual',
    organizationName: '',
    address: '',
    candidateName: profile.name || '',
    registerNumber: '',
    certificateType: '',
    courseName: '',
    department: '',
    passingYear: '',
    semester: '',
    purpose: '',
  }
}

const DOCUMENT_FIELDS = [
  { name: 'original_certificate', title: 'Original certificate copy', required: true },
  { name: 'marksheet', title: 'Marksheet', required: false },
  { name: 'applicant_id', title: 'Applicant ID proof', required: true },
]

function ApplicationForm({ profile, onSubmit }) {
  const [form, setForm] = useState(() => createInitialForm(profile))
  const [files, setFiles] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const documentFields = form.applicantType === 'organization'
    ? [...DOCUMENT_FIELDS, { name: 'authorization_letter', title: 'Authorisation letter', required: true }]
    : DOCUMENT_FIELDS

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (name === 'applicantType' && value === 'individual') {
      setFiles((current) => (
        Object.fromEntries(Object.entries(current).filter(([key]) => key !== 'authorization_letter'))
      ))
    }
    setError('')
    setSuccess('')
  }

  function updateFile(event) {
    const { name, files: selectedFiles } = event.target
    const file = selectedFiles?.[0]
    if (!file) return
    if (file.size > MAX_FILE_SIZE) {
      setFiles((current) => ({ ...current, [name]: null }))
      event.currentTarget.value = ''
      setError('Each file must be 20 MB or smaller.')
      return
    }
    setFiles((current) => ({ ...current, [name]: file }))
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    const formElement = event.currentTarget
    const payload = new FormData()
    Object.entries(form).forEach(([name, value]) => payload.append(name, value))
    Object.entries(files).forEach(([name, file]) => {
      if (file) payload.append(name, file)
    })

    try {
      const application = await onSubmit(payload)
      setSuccess(`Application ${application.applicationNumber} submitted successfully.`)
      setForm(createInitialForm(profile))
      setFiles({})
      formElement.reset()
    } catch (submitError) {
      setError(submitError.message || 'Unable to submit the application.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="content-card" id="application-form">
      <div className="card-heading">
        <div>
          <p className="eyebrow">NEW APPLICATION</p>
          <h2>Apply for verification</h2>
          <p className="card-subtitle">Only certificates issued by Periyar University are eligible.</p>
        </div>
        <span className="section-icon"><FileCheck2 size={20} /></span>
      </div>
      <form className="application-form" onSubmit={handleSubmit}>
        <h3 className="form-section-title">Applicant details</h3>
        <div className="form-grid">
          <label className="field">
            <span>Applicant type</span>
            <select name="applicantType" value={form.applicantType} onChange={updateField} required>
              <option value="individual">Individual</option>
              <option value="organization">Organisation</option>
            </select>
          </label>
          {form.applicantType === 'organization' && (
            <label className="field">
              <span>Organisation name</span>
              <input
                name="organizationName"
                value={form.organizationName}
                onChange={updateField}
                maxLength={200}
                required
              />
            </label>
          )}
          <label className="field">
            <span>Applicant name</span>
            <input value={profile.name} readOnly />
          </label>
          <label className="field">
            <span>Email address</span>
            <input value={profile.email} readOnly />
          </label>
          <label className="field">
            <span>Mobile number</span>
            <input value={profile.phone || ''} readOnly />
          </label>
          <label className="field field-full">
            <span>Address</span>
            <textarea name="address" value={form.address} onChange={updateField} rows={3} maxLength={500} required />
          </label>
        </div>

        <h3 className="form-section-title">Certificate details</h3>
        <div className="form-grid">
          <label className="field">
            <span>Candidate name</span>
            <input name="candidateName" value={form.candidateName} onChange={updateField} maxLength={120} required />
          </label>
          <label className="field">
            <span>Register number</span>
            <input name="registerNumber" value={form.registerNumber} onChange={updateField} maxLength={60} required />
          </label>
          <label className="field">
            <span>Certificate type</span>
            <select name="certificateType" value={form.certificateType} onChange={updateField} required>
              <option value="">Select a certificate</option>
              <option>Degree certificate</option>
              <option>Provisional certificate</option>
              <option>Diploma certificate</option>
              <option>Mark sheet</option>
              <option>Other</option>
            </select>
          </label>
          <label className="field">
            <span>Degree / course</span>
            <input name="courseName" value={form.courseName} onChange={updateField} maxLength={160} required />
          </label>
          <label className="field">
            <span>Department</span>
            <input name="department" value={form.department} onChange={updateField} maxLength={160} required />
          </label>
          <label className="field">
            <span>Year of passing</span>
            <input
              name="passingYear"
              type="number"
              min="1900"
              max={CURRENT_YEAR}
              value={form.passingYear}
              onChange={updateField}
              required
            />
          </label>
          <label className="field">
            <span>Semester (if applicable)</span>
            <input name="semester" value={form.semester} onChange={updateField} maxLength={40} />
          </label>
          <label className="field">
            <span>Verification purpose</span>
            <select name="purpose" value={form.purpose} onChange={updateField} required>
              <option value="">Select a purpose</option>
              <option value="higher_education">Higher education</option>
              <option value="employment">Employment</option>
              <option value="visa_embassy">Visa / Embassy</option>
              <option value="government_purpose">Government purpose</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>

        <h3 className="form-section-title">Supporting documents</h3>
        <div className="upload-grid">
          {documentFields.map((item) => (
            <label className="upload-box" key={item.name}>
              <input
                type="file"
                name={item.name}
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={updateFile}
                required={item.required}
              />
              <span className="upload-icon"><Upload size={19} /></span>
              <span className="upload-copy">
                <strong>{item.title}{item.required ? ' · required' : ' · optional'}</strong>
                <span>{files[item.name]?.name || 'PDF, JPG or PNG · max 20 MB'}</span>
              </span>
              <span className="upload-action">{files[item.name] ? 'Change' : 'Browse'}</span>
            </label>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {success && <p className="application-success" role="status">{success}</p>}
        <div className="form-footer">
          <p className="demo-notice">
            <LockKeyhole size={15} />
            Documents are stored privately and accessible only to the application owner.
          </p>
          <button className="button button-primary" type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit application'}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </section>
  )
}

const documentLabels = {
  original_certificate: 'Original certificate',
  marksheet: 'Marksheet',
  applicant_id: 'Applicant ID proof',
  authorization_letter: 'Authorisation letter',
}

function MyApplications({ applications, loading, error }) {
  return (
    <section className="content-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">APPLICATION HISTORY</p>
          <h2>My applications</h2>
        </div>
        <span className="section-icon"><FileText size={20} /></span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? (
        <p className="card-subtitle" aria-live="polite">Loading your applications…</p>
      ) : applications.length === 0 ? (
        <p className="card-subtitle">You have not submitted an application yet.</p>
      ) : (
        <div className="application-records">
          {applications.map((application) => (
            <article className="application-record" key={application.id}>
              <div className="card-heading">
                <div>
                  <p className="eyebrow">APPLICATION ACKNOWLEDGEMENT</p>
                  <h3>{application.applicationNumber}</h3>
                </div>
                <span className="status-pill status-blue"><CheckCircle2 size={14} /> Submitted</span>
              </div>
              <p className="application-submitted-date">Submitted {formatDate(application.submittedAt)}</p>
              <dl className="details-grid">
                <div><dt>Applicant</dt><dd>{application.applicantName}</dd></div>
                {application.organizationName && (
                  <div><dt>Organisation</dt><dd>{application.organizationName}</dd></div>
                )}
                <div><dt>Candidate</dt><dd>{application.candidateName}</dd></div>
                <div><dt>Register number</dt><dd>{application.registerNumber}</dd></div>
                <div><dt>Certificate</dt><dd>{application.certificateType}</dd></div>
                <div><dt>Course / Department</dt><dd>{application.courseName} · {application.department}</dd></div>
                <div><dt>Year of passing</dt><dd>{application.passingYear}</dd></div>
                <div><dt>Purpose</dt><dd>{application.purpose.replaceAll('_', ' ')}</dd></div>
              </dl>
              <div className="document-list">
                <span className="detail-label">Your documents</span>
                {application.documents.map((document) => (
                  <a
                    className="application-document-link"
                    href={document.downloadUrl}
                    key={document.id}
                  >
                    <FileText size={16} />
                    <span>{documentLabels[document.type] || document.type}: {document.originalFilename}</span>
                    <ArrowDownToLine size={15} />
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function ApplicantDashboard({
  profile,
  applications,
  applicationsLoading,
  applicationsError,
  authError,
  onSignOut,
  onSubmitApplication,
}) {
  const latestApplication = applications[0] || null

  return (
    <PortalLayout profile={profile} onSignOut={onSignOut}>
      <main className="page-container">
        <section className="welcome-banner">
          <div>
            <p className="eyebrow">APPLICANT WORKSPACE</p>
            <h1>Good day, {profile.name.split(' ')[0]}.</h1>
            <p>Apply for certificate verification and follow your request through to the acknowledgement.</p>
          </div>
          <div className="banner-seal" aria-hidden="true">
            <span className="mark-lines"><i /><i /><i /></span>
          </div>
        </section>
        {authError && <p className="form-error" role="alert">{authError}</p>}

        <div className="dashboard-grid">
          <div className="dashboard-main">
            <WorkflowProgress latestApplication={latestApplication} />
            <MyApplications
              applications={applications}
              loading={applicationsLoading}
              error={applicationsError}
            />
            <ApplicationForm profile={profile} onSubmit={onSubmitApplication} />
          </div>

          <aside className="dashboard-aside">
            <section className="aside-card status-summary">
              <p className="eyebrow">APPLICATION STATUS</p>
              <span className={`status-illustration ${latestApplication ? 'has-application' : ''}`}>
                {latestApplication ? <FileCheck2 size={24} /> : <FileText size={24} />}
              </span>
              <h2>{latestApplication ? latestApplication.applicationNumber : 'Ready when you are'}</h2>
              <p>
                {applications.length
                  ? `${applications.length} application${applications.length === 1 ? '' : 's'} submitted.`
                  : 'Complete the application form to begin your verification request.'}
              </p>
              {!latestApplication && (
                <a className="text-link" href="#application-form">
                  Start application <ArrowRight size={15} />
                </a>
              )}
            </section>
            <section className="aside-card help-card">
              <span className="help-icon"><Info size={17} /></span>
              <div>
                <h3>Before you apply</h3>
                <p>Only Periyar University certificates are covered. Keep the original certificate and valid identity proof ready.</p>
              </div>
            </section>
            <div className="prototype-note">
              <Clock3 size={15} />
              <p>Payment, staff review, and final responses will be added in later phases.</p>
            </div>
          </aside>
        </div>
      </main>
    </PortalLayout>
  )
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
