import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './assets/css/App.css'
import ApplicantPortal from './pages/applicant/ApplicantPortal.jsx'
import StaffLogin from './pages/staff/StaffLogin.jsx'
import StaffReview from './pages/staff/StaffReview.jsx'

const STORAGE_KEY = 'periyar-genuineness-demo'

function readApplication(userId) {
  try {
    const savedApplication = window.localStorage.getItem(`${STORAGE_KEY}:${userId}`)
    return savedApplication ? JSON.parse(savedApplication) : null
  } catch (error) {
    console.error('Unable to read the saved demo application.', error)
    return null
  }
}

async function postAuthRequest(endpoint, payload) {
  let response
  try {
    response = await fetch(`/api/auth/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    })
  } catch (error) {
    console.error('Authentication request failed.', error)
    throw new Error('Unable to reach the authentication service. Check that the API and database are running.')
  }

  let result
  try {
    result = await response.json()
  } catch (error) {
    console.error('The authentication service returned an invalid response.', error)
    throw new Error('The authentication service returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result.message || 'Unable to authenticate.')
  }

  return result.user
}

function PortalRoutes() {
  const [profile, setProfile] = useState(null)
  const [application, setApplication] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' })
        if (response.status === 401) return
        if (!response.ok) throw new Error('Unable to restore the applicant session.')

        const result = await response.json()
        if (active) {
          setProfile(result.user)
          setApplication(result.user.role === 'applicant' ? readApplication(result.user.id) : null)
        }
      } catch (error) {
        console.error('Unable to restore the applicant session.', error)
        if (active) {
          setAuthError('Unable to reach the authentication service. Check that the API and database are running.')
        }
      } finally {
        if (active) setAuthLoading(false)
      }
    }

    restoreSession()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!profile || !application) return
    try {
      window.localStorage.setItem(`${STORAGE_KEY}:${profile.id}`, JSON.stringify(application))
    } catch (error) {
      console.error('Unable to save the demo application in this browser.', error)
    }
  }, [profile, application])

  async function registerApplicant(details) {
    const user = await postAuthRequest('register', details)
    setProfile(user)
    setApplication(readApplication(user.id))
    setAuthError('')
  }

  async function signInApplicant(credentials) {
    const user = await postAuthRequest('login', credentials)
    setProfile(user)
    setApplication(readApplication(user.id))
    setAuthError('')
  }

  async function signInStaff(credentials) {
    const user = await postAuthRequest('staff/login', credentials)
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw new Error('This account does not have staff access.')
    }
    setProfile(user)
    setApplication(null)
    setAuthError('')
  }

  async function signOutPortal() {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) throw new Error('Unable to sign out.')
      setProfile(null)
      setApplication(null)
    } catch (error) {
      console.error('Portal sign out failed.', error)
      setAuthError('Unable to sign out. Please try again.')
    }
  }

  function submitApplication(details) {
    const timestamp = Date.now()
    setApplication({
      ...details,
      applicationNumber: `PU-GEN-${new Date().getFullYear()}-${String(timestamp).slice(-6)}`,
      submittedAt: new Date().toISOString(),
      paymentStatus: 'unpaid',
      receiptNumber: null,
      paidAt: null,
      verificationStatus: 'pending',
      verifiedAt: null,
      decisionStatus: 'pending',
      decidedAt: null,
    })
  }

  function payApplicationFee() {
    setApplication((current) => {
      if (!current || current.paymentStatus === 'paid') return current

      const timestamp = Date.now()
      return {
        ...current,
        paymentStatus: 'paid',
        receiptNumber: `PU-RCPT-${String(timestamp).slice(-8)}`,
        paidAt: new Date().toISOString(),
      }
    })
  }

  function verifyApplication() {
    setApplication((current) => {
      if (
        !current ||
        current.paymentStatus !== 'paid' ||
        current.verificationStatus !== 'pending'
      ) {
        return current
      }

      return {
        ...current,
        verificationStatus: 'verified',
        verifiedAt: new Date().toISOString(),
      }
    })
  }

  function decideApplication(decisionStatus) {
    setApplication((current) => {
      if (
        !current ||
        current.verificationStatus !== 'verified' ||
        current.decisionStatus !== 'pending'
      ) {
        return current
      }

      return {
        ...current,
        decisionStatus,
        decidedAt: new Date().toISOString(),
      }
    })
  }

  const hasStaffAccess = profile?.role === 'staff' || profile?.role === 'admin'

  return (
    <Routes>
      <Route
        path="/"
        element={
          hasStaffAccess
            ? <Navigate to="/staff/dashboard" replace />
            : (
              <ApplicantPortal
                profile={profile}
                application={application}
                authLoading={authLoading}
                authError={authError}
                onRegister={registerApplicant}
                onSignIn={signInApplicant}
                onSignOut={signOutPortal}
                onSubmitApplication={submitApplication}
                onPay={payApplicationFee}
              />
            )
        }
      />
      <Route
        path="/staff/login"
        element={
          authLoading
            ? <StaffLogin authLoading />
            : hasStaffAccess
              ? <Navigate to="/staff/dashboard" replace />
              : (
                <StaffLogin
                  profile={profile}
                  authError={authError}
                  onLogin={signInStaff}
                  onSignOut={signOutPortal}
                />
              )
        }
      />
      <Route path="/staff" element={<Navigate to="/staff/login" replace />} />
      <Route
        path="/staff/dashboard"
        element={
          authLoading
            ? <StaffLogin authLoading />
            : hasStaffAccess
              ? (
                <StaffReview
                  profile={profile}
                  application={application}
                  authError={authError}
                  onSignOut={signOutPortal}
                  onVerify={verifyApplication}
                  onDecide={decideApplication}
                />
              )
              : <Navigate to="/staff/login" replace />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <PortalRoutes />
    </BrowserRouter>
  )
}

export default App
