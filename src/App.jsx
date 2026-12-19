import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './assets/css/App.css'
import ApplicantPortal from './pages/applicant/ApplicantPortal.jsx'
import StaffLogin from './pages/staff/StaffLogin.jsx'
import StaffReview from './pages/staff/StaffReview.jsx'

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
  const [applications, setApplications] = useState([])
  const [applicationsLoading, setApplicationsLoading] = useState(false)
  const [applicationsError, setApplicationsError] = useState('')
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const applicationRequestId = useRef(0)
  const currentApplicantId = useRef(null)

  async function loadApplications(isActive = () => true) {
    const requestId = ++applicationRequestId.current
    setApplicationsLoading(true)
    setApplicationsError('')
    try {
      const response = await fetch('/api/applications', { credentials: 'include' })
      let result
      try {
        result = await response.json()
      } catch (error) {
        console.error('The applications service returned an invalid response.', error)
        throw new Error('The applications service returned an invalid response.')
      }
      if (!response.ok) {
        throw new Error(result.message || 'Unable to load applications.')
      }
      if (requestId === applicationRequestId.current && isActive()) {
        setApplications(result.applications)
      }
    } catch (error) {
      console.error('Unable to load applicant applications.', error)
      if (requestId === applicationRequestId.current && isActive()) {
        setApplications([])
        setApplicationsError(error.message || 'Unable to load applications.')
      }
    } finally {
      if (requestId === applicationRequestId.current && isActive()) {
        setApplicationsLoading(false)
      }
    }
  }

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
          currentApplicantId.current = result.user.role === 'applicant' ? result.user.id : null
          if (currentApplicantId.current) {
            await loadApplications(() => active)
          } else {
            setApplications([])
          }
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

  async function registerApplicant(details) {
    const user = await postAuthRequest('register', details)
    currentApplicantId.current = user.id
    setProfile(user)
    setAuthError('')
    await loadApplications()
  }

  async function signInApplicant(credentials) {
    const user = await postAuthRequest('login', credentials)
    currentApplicantId.current = user.id
    setProfile(user)
    setAuthError('')
    await loadApplications()
  }

  async function signInStaff(credentials) {
    const user = await postAuthRequest('staff/login', credentials)
    if (user.role !== 'staff' && user.role !== 'admin') {
      throw new Error('This account does not have staff access.')
    }
    currentApplicantId.current = null
    applicationRequestId.current += 1
    setProfile(user)
    setApplications([])
    setApplicationsLoading(false)
    setApplicationsError('')
    setAuthError('')
  }

  async function signOutPortal() {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) throw new Error('Unable to sign out.')
      currentApplicantId.current = null
      applicationRequestId.current += 1
      setProfile(null)
      setApplications([])
      setApplicationsLoading(false)
    } catch (error) {
      console.error('Portal sign out failed.', error)
      setAuthError('Unable to sign out. Please try again.')
    }
  }

  async function submitApplication(formData) {
    const applicantId = currentApplicantId.current
    let response
    try {
      response = await fetch('/api/applications', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
    } catch (error) {
      console.error('Application submission request failed.', error)
      throw new Error('Unable to reach the application service.')
    }

    let result
    try {
      result = await response.json()
    } catch (error) {
      console.error('The application service returned an invalid response.', error)
      throw new Error('The application service returned an invalid response.')
    }
    if (!response.ok) {
      throw new Error(result.message || 'Unable to submit the application.')
    }
    if (applicantId && currentApplicantId.current === applicantId) {
      setApplications((current) => [result.application, ...current])
    }
    return result.application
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
                applications={applications}
                applicationsLoading={applicationsLoading}
                applicationsError={applicationsError}
                authLoading={authLoading}
                authError={authError}
                onRegister={registerApplicant}
                onSignIn={signInApplicant}
                onSignOut={signOutPortal}
                onSubmitApplication={submitApplication}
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
                  application={null}
                  authError={authError}
                  onSignOut={signOutPortal}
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
