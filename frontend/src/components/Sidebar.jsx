import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const userLinks = [
    ['/dashboard', 'Dashboard', 'Home', 'OV'], ['/requests', 'Requests', 'Requests', 'RQ'], ['/requests/new', 'New Request', 'New', '+']
  ]
  const registrar = [
    ['/admin', 'Request Overview', 'Overview', 'OV'], ['/admin/requests', 'Manage Requests', 'Queue', 'RQ']
  ]
  const admin = [
    ['/admin/requests', 'Manage Requests', 'Requests', 'RQ'],
    ['/admin/users', 'Users', 'Users', 'US'],
    ['/admin/email', 'Email Logs', 'Email', 'EM'], ['/admin/audit-logs', 'Audit Logs', 'Audit', 'AU']
  ]
  const accountLinks = [
    ['/notifications', 'Notifications', 'Alerts', 'NT'],
    ['/profile', 'Profile', 'Profile', 'ME']
  ]
  const link = ([path, label, compact, icon]) => <NavLink
    key={path}
    to={path}
    end={path !== '/requests' && path !== '/admin/requests'}
    className={({ isActive }) => isActive && !(path === '/requests' && pathname === '/requests/new') ? 'active' : undefined}
    aria-label={label}
  >
    <span className="sidebar-icon" aria-hidden="true">{icon}</span>
    <span className="sidebar-desktop-label">{label}</span>
    <span className="sidebar-mobile-label">{compact}</span>
  </NavLink>
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <nav className="sidebar-primary">
        {user?.role === 'User' && <><div className="sidebar-section-label">Workspace</div>{userLinks.map(link)}</>}
        {user?.role === 'Registrar' && <><div className="sidebar-section-label">Request Management</div>{registrar.map(link)}</>}
        {user?.role === 'Administrator' && <><div className="sidebar-section-label">Administration</div>{admin.map(link)}</>}
      </nav>
      <nav className="sidebar-account" aria-label="Account">
        <div className="sidebar-section-label">Account</div>
        {accountLinks.map(link)}
        <button className="sidebar-signout" type="button" onClick={logout}>
          <span className="sidebar-icon" aria-hidden="true">OUT</span>
          <span className="sidebar-desktop-label">Sign out</span>
          <span className="sidebar-mobile-label">Sign out</span>
        </button>
      </nav>
    </aside>
  )
}
