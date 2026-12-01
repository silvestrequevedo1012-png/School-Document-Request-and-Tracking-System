import { useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function SidebarIcon({ name }) {
  const paths = {
    dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="7" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /><rect x="13.5" y="13.5" width="7" height="7" rx="1" /></>,
    requests: <><path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" /><path d="M14 3.5v5h5M9 13h6M9 16.5h6" /></>,
    new: <><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></>,
    notifications: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></>,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" /></>,
    users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1a5.5 5.5 0 0 1 11 0v1M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8V20" /></>,
    email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    audit: <><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" /><path d="m3 6 2-2" /></>,
  }
  return <span className="sidebar-icon" aria-hidden="true"><svg viewBox="0 0 24 24">{paths[name]}</svg></span>
}

export default function Sidebar({ mobileOpen = false, onClose = () => {} }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!mobileOpen) return
    const closeOnEscape = event => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [mobileOpen, onClose])
  const userLinks = [
    ['/dashboard', 'Dashboard', 'Home', 'dashboard'], ['/requests', 'Requests', 'Requests', 'requests'], ['/requests/new', 'New Request', 'New', 'new']
  ]
  const registrar = [
    ['/admin', 'Request Overview', 'Overview', 'dashboard'], ['/admin/requests', 'Manage Requests', 'Queue', 'requests']
  ]
  const admin = [
    ['/admin/requests', 'Manage Requests', 'Requests', 'requests'],
    ['/admin/users', 'Users', 'Users', 'users'],
    ['/admin/email', 'Email Logs', 'Email', 'email'], ['/admin/audit-logs', 'Audit Logs', 'Audit', 'audit']
  ]
  const accountLinks = [
    ['/notifications', 'Notifications', 'Alerts', 'notifications'],
    ['/profile', 'Profile', 'Profile', 'profile']
  ]
  const link = ([path, label, compact, icon]) => <NavLink
    key={path}
    to={path}
    end={path !== '/requests' && path !== '/admin/requests'}
    className={({ isActive }) => isActive && !(path === '/requests' && pathname === '/requests/new') ? 'active' : undefined}
    aria-label={label}
    onClick={onClose}
  >
    <SidebarIcon name={icon} />
    <span className="sidebar-desktop-label">{label}</span>
    <span className="sidebar-mobile-label">{compact}</span>
  </NavLink>
  return (
    <>
      <button className={`mobile-sidebar-backdrop${mobileOpen ? ' open' : ''}`} type="button" aria-label="Close navigation menu" tabIndex={mobileOpen ? 0 : -1} onClick={onClose} />
      <aside className={`sidebar${mobileOpen ? ' mobile-open' : ''}`} id="primary-sidebar" aria-label="Main navigation">
      <nav className="sidebar-primary">
        {user?.role === 'User' && <><div className="sidebar-section-label">Workspace</div>{userLinks.map(link)}</>}
        {user?.role === 'Registrar' && <><div className="sidebar-section-label">Request Management</div>{registrar.map(link)}</>}
        {user?.role === 'Administrator' && <><div className="sidebar-section-label">Administration</div>{admin.map(link)}</>}
      </nav>
      <nav className="sidebar-account" aria-label="Account">
        <div className="sidebar-section-label">Account</div>
        {accountLinks.map(link)}
        <button className="sidebar-signout" type="button" onClick={() => { onClose(); logout() }}>
          <SidebarIcon name="logout" />
          <span className="sidebar-desktop-label">Sign out</span>
          <span className="sidebar-mobile-label">Sign out</span>
        </button>
      </nav>
      </aside>
    </>
  )
}
