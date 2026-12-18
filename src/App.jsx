import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import ApplicantPortal from './pages/applicant/ApplicantPortal.jsx'
import StaffReview from './pages/staff/StaffReview.jsx'

const STORAGE_KEY = 'periyar-genuineness-demo'

function readPortalState() {
  try {
    const savedState = window.localStorage.getItem(STORAGE_KEY)
    if (!savedState) return { profile: null, application: null, signedIn: false }

    const parsedState = JSON.parse(savedState)
    return {
      profile: parsedState.profile || null,
      application: parsedState.application || null,
      signedIn: parsedState.signedIn ?? Boolean(parsedState.profile),
    }
  } catch (error) {
    console.error('Unable to read the saved demo application.', error)
    return { profile: null, application: null, signedIn: false }
  }
}

function PortalRoutes() {
  const [portal, setPortal] = useState(readPortalState)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(portal))
    } catch (error) {
      console.error('Unable to save the demo application in this browser.', error)
    }
  }, [portal])

  function registerApplicant(profile) {
    setPortal((current) => ({ ...current, profile, signedIn: true }))
  }

  function signInApplicant() {
    setPortal((current) => ({ ...current, signedIn: true }))
  }

  function signOutApplicant() {
    setPortal((current) => ({ ...current, signedIn: false }))
  }

  function submitApplication(details) {
    const timestamp = Date.now()
    setPortal((current) => ({
      ...current,
      application: {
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
      },
    }))
  }

  function payApplicationFee() {
    setPortal((current) => {
      if (!current.application || current.application.paymentStatus === 'paid') {
        return current
      }

      const timestamp = Date.now()
      return {
        ...current,
        application: {
          ...current.application,
          paymentStatus: 'paid',
          receiptNumber: `PU-RCPT-${String(timestamp).slice(-8)}`,
          paidAt: new Date().toISOString(),
        },
      }
    })
  }

  function verifyApplication() {
    setPortal((current) => {
      if (
        !current.application ||
        current.application.paymentStatus !== 'paid' ||
        current.application.verificationStatus !== 'pending'
      ) {
        return current
      }

      return {
        ...current,
        application: {
          ...current.application,
          verificationStatus: 'verified',
          verifiedAt: new Date().toISOString(),
        },
      }
    })
  }

  function decideApplication(decisionStatus) {
    setPortal((current) => {
      if (
        !current.application ||
        current.application.verificationStatus !== 'verified' ||
        current.application.decisionStatus !== 'pending'
      ) {
        return current
      }

      return {
        ...current,
        application: {
          ...current.application,
          decisionStatus,
          decidedAt: new Date().toISOString(),
        },
      }
    })
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <ApplicantPortal
            profile={portal.signedIn ? portal.profile : null}
            application={portal.application}
            existingProfile={portal.profile}
            onRegister={registerApplicant}
            onSignIn={signInApplicant}
            onSignOut={signOutApplicant}
            onSubmitApplication={submitApplication}
            onPay={payApplicationFee}
          />
        }
      />
      <Route
        path="/staff"
        element={
          <StaffReview
            profile={portal.signedIn ? portal.profile : null}
            application={portal.application}
            onVerify={verifyApplication}
            onDecide={decideApplication}
          />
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
