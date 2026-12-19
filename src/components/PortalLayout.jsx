import { Landmark, LogOut, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'

function PortalLayout({ profile, onSignOut, children }) {
  const hasStaffAccess = profile?.role === 'staff' || profile?.role === 'admin'

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <NavLink className="brand" to="/" aria-label="Periyar University portal home">
          <span className="brand-mark">
            <Landmark size={21} strokeWidth={1.8} />
          </span>
          <span className="brand-copy">
            <strong>PERIYAR UNIVERSITY</strong>
            <span>Certificate Genuineness Portal</span>
          </span>
        </NavLink>

        <nav className="portal-nav" aria-label="Portal sections">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Applicant
          </NavLink>
          <NavLink
            to={hasStaffAccess ? '/staff/dashboard' : '/staff/login'}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            {hasStaffAccess ? 'Staff dashboard' : 'Staff login'}
          </NavLink>
        </nav>

        <div className="header-account">
          <span className="account-avatar" aria-hidden="true">
            {profile?.name ? profile.name.charAt(0).toUpperCase() : <UserRound size={17} />}
          </span>
          <span className="account-name">{profile?.name || 'Demo portal'}</span>
          {profile && onSignOut && (
            <button
              className="icon-button signout-button"
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      </header>
      {children}
    </div>
  )
}

export default PortalLayout
