import { useState } from 'react'
import { ArrowRight, Check, LockKeyhole, ShieldCheck } from 'lucide-react'
import PortalLayout from '../../components/PortalLayout.jsx'

function StaffLogin({ profile, authLoading, authError, onLogin, onSignOut }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onLogin({ email: email.trim().toLowerCase(), password })
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PortalLayout profile={profile} onSignOut={onSignOut}>
      <main className="auth-page">
        {authLoading ? (
          <section className="auth-card" aria-live="polite">
            <p className="eyebrow">STAFF ACCESS</p>
            <h2>Checking your session…</h2>
          </section>
        ) : (
          <>
            <section className="auth-intro">
              <span className="eyebrow"><LockKeyhole size={14} /> STAFF ACCESS</span>
              <h1>University review,<br />with care.</h1>
              <p>Sign in with your authorised university staff account to access manual certificate review.</p>
              <div className="auth-points">
                <span><Check size={16} /> Review assigned applications</span>
                <span><Check size={16} /> Record verification decisions</span>
                <span><Check size={16} /> Keep applicant records protected</span>
              </div>
            </section>

            <section className="auth-card" aria-labelledby="staff-access-heading">
              <div className="auth-card-heading">
                <span className="section-icon"><ShieldCheck size={20} /></span>
                <div>
                  <p className="eyebrow">AUTHORISED PERSONNEL</p>
                  <h2 id="staff-access-heading">Staff login</h2>
                </div>
              </div>

              <form className="form-stack staff-login-form" onSubmit={handleSubmit}>
                <label className="field">
                  <span>Email address</span>
                  <input
                    autoComplete="username"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="staff@periyaruniversity.ac.in"
                    required
                  />
                </label>
                <label className="field">
                  <span>Password</span>
                  <input
                    autoComplete="current-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    maxLength={72}
                    required
                  />
                </label>
                {(error || authError) && (
                  <p className="form-error" role="alert">{error || authError}</p>
                )}
                <button className="button button-primary button-wide" type="submit" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign in to staff portal'}
                  <ArrowRight size={17} />
                </button>
              </form>

              <p className="demo-notice staff-login-notice">
                Staff accounts are provisioned by administrators. Applicant registration does not grant staff access.
              </p>
            </section>
          </>
        )}
      </main>
    </PortalLayout>
  )
}

export default StaffLogin
