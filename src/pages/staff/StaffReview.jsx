import {
  BadgeCheck,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  FileCheck2,
  FileText,
  ShieldCheck,
} from 'lucide-react'
import PortalLayout from '../../components/PortalLayout.jsx'

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function StaffReview({ profile, application, authError, onSignOut, onVerify, onDecide }) {
  const canReview = application?.paymentStatus === 'paid'
  const verified = application?.verificationStatus === 'verified'
  const decided = application?.decisionStatus !== 'pending' && Boolean(application)

  return (
    <PortalLayout profile={profile} onSignOut={onSignOut}>
      <main className="page-container staff-page">
        <section className="welcome-banner staff-banner">
          <div>
            <p className="eyebrow">STAFF WORKSPACE · DEMO</p>
            <h1>Application review</h1>
            <p>Review submitted documents, record verification, and issue a final decision.</p>
          </div>
          <div className="staff-banner-icon"><ShieldCheck size={25} /></div>
        </section>
        {authError && <p className="form-error" role="alert">{authError}</p>}

        {!application ? (
          <section className="empty-queue content-card">
            <span className="empty-icon"><ClipboardCheck size={27} /></span>
            <p className="eyebrow">REVIEW QUEUE</p>
            <h2>No application to review</h2>
            <p>Register as an applicant and submit an application to populate this demo review queue.</p>
          </section>
        ) : !canReview ? (
          <section className="empty-queue content-card">
            <span className="empty-icon"><CircleAlert size={27} /></span>
            <p className="eyebrow">PAYMENT REQUIRED</p>
            <h2>Application is awaiting payment</h2>
            <p>The application appears here for review after the applicant completes the demo payment step.</p>
            <span className="queue-number">Application {application.applicationNumber}</span>
          </section>
        ) : (
          <div className="review-grid">
            <div className="review-main">
              <section className="content-card">
                <div className="card-heading">
                  <div>
                    <p className="eyebrow">REVIEW QUEUE · 1 APPLICATION</p>
                    <h2>Credential details</h2>
                  </div>
                  <span className={`status-pill ${decided ? 'status-green' : verified ? 'status-blue' : 'status-amber'}`}>
                    {decided ? <CheckCircle2 size={14} /> : verified ? <BadgeCheck size={14} /> : <CircleAlert size={14} />}
                    {decided ? 'Decision issued' : verified ? 'Verified' : 'Needs review'}
                  </span>
                </div>
                <div className="application-number">
                  <span>Application number</span>
                  <strong>{application.applicationNumber}</strong>
                </div>
                <dl className="details-grid review-details">
                  <div><dt>Applicant</dt><dd>{application.applicantName}</dd></div>
                  <div><dt>Email</dt><dd>{application.applicantEmail}</dd></div>
                  <div><dt>Certificate type</dt><dd>{application.certificateType}</dd></div>
                  <div><dt>Certificate number</dt><dd>{application.certificateNumber}</dd></div>
                  <div><dt>Institution</dt><dd>{application.institution}</dd></div>
                  <div><dt>Purpose</dt><dd>{application.purpose}</dd></div>
                  <div><dt>Submitted</dt><dd>{formatDate(application.submittedAt)}</dd></div>
                  <div><dt>Payment receipt</dt><dd>{application.receiptNumber}</dd></div>
                </dl>
              </section>

              <section className="content-card">
                <div className="card-heading">
                  <div>
                    <p className="eyebrow">STEP 04 · MANUAL VERIFICATION</p>
                    <h2>Documents for review</h2>
                    <p className="card-subtitle">Confirm the uploaded files before recording verification.</p>
                  </div>
                  <span className="section-icon"><FileCheck2 size={20} /></span>
                </div>
                <div className="review-documents">
                  {[application.certificateFile, application.identityFile].map((filename) => (
                    <div className="review-document" key={filename}>
                      <span className="document-icon"><FileText size={18} /></span>
                      <span><strong>{filename}</strong><small>Applicant-uploaded document</small></span>
                      <span className="document-status"><Check size={14} /> Received</span>
                    </div>
                  ))}
                </div>
                {!verified ? (
                  <div className="review-action">
                    <p><CircleAlert size={16} /> After checking the documents, record the manual verification.</p>
                    <button className="button button-primary" type="button" onClick={onVerify}>
                      <BadgeCheck size={17} /> Mark documents verified
                    </button>
                  </div>
                ) : (
                  <div className="verification-complete">
                    <CheckCircle2 size={18} />
                    <span>Documents verified on {formatDate(application.verifiedAt)}</span>
                  </div>
                )}
              </section>

              {verified && (
                <section className="decision-card">
                  <div>
                    <p className="eyebrow">STEP 05 · FINAL DECISION</p>
                    <h2>{decided ? 'Decision recorded' : 'Issue final decision'}</h2>
                    <p>
                      {decided
                        ? `This application was ${application.decisionStatus} on ${formatDate(application.decidedAt)}.`
                        : 'Once the review is complete, approve or decline the genuineness request.'}
                    </p>
                  </div>
                  {!decided && (
                    <div className="decision-actions">
                      <button className="button button-primary" type="button" onClick={() => onDecide('approved')}>
                        <CheckCircle2 size={17} /> Approve
                      </button>
                      <button className="button button-danger" type="button" onClick={() => onDecide('rejected')}>
                        Decline
                      </button>
                    </div>
                  )}
                  {decided && (
                    <span className={`status-pill ${application.decisionStatus === 'approved' ? 'status-green' : 'status-red'}`}>
                      {application.decisionStatus === 'approved' ? 'Approved' : 'Not approved'}
                    </span>
                  )}
                </section>
              )}
            </div>

            <aside className="dashboard-aside">
              <section className="aside-card">
                <p className="eyebrow">REVIEW CHECKLIST</p>
                <ul className="review-checklist">
                  <li className="checklist-done"><CheckCircle2 size={17} /><span>Application submitted</span></li>
                  <li className="checklist-done"><CheckCircle2 size={17} /><span>Payment confirmed</span></li>
                  <li className={verified ? 'checklist-done' : ''}>
                    {verified ? <CheckCircle2 size={17} /> : <span className="checklist-number">3</span>}
                    <span>Manual verification</span>
                  </li>
                  <li className={decided ? 'checklist-done' : ''}>
                    {decided ? <CheckCircle2 size={17} /> : <span className="checklist-number">4</span>}
                    <span>Final decision</span>
                  </li>
                </ul>
              </section>
              <div className="prototype-note">
                <CircleAlert size={15} />
                <p>Application data in this review queue is demonstration data and is not connected to university records.</p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </PortalLayout>
  )
}

export default StaffReview
