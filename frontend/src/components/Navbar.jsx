import { Link, useLocation } from 'react-router-dom'
import NotificationDropdown from './NotificationDropdown'
import { useAuth } from '../context/AuthContext'

export default function Navbar({ darkMode, onToggleDarkMode, mobileMenuOpen, onMenuToggle }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const home = user?.role === 'Administrator'
    ? '/admin/users'
    : user?.role === 'Registrar'
      ? '/admin'
      : '/dashboard'
  const labels = {
    '/admin': 'Request overview',
    '/admin/requests': 'Manage requests',
    '/admin/users': 'User management',
    '/admin/email': 'Email logs',
    '/admin/audit-logs': 'Audit logs',
    '/dashboard': 'Dashboard',
    '/requests': 'Request history',
    '/requests/new': 'New request',
    '/notifications': 'Notifications',
    '/profile': 'Profile',
    '/complete-profile': 'Profile setup',
  }
  const breadcrumb = labels[pathname] || (pathname.startsWith('/admin/requests/') || pathname.startsWith('/requests/')
    ? 'Request details'
    : 'Workspace')
  return (
    <header className="navbar">
      <button className="mobile-menu-toggle" type="button" onClick={onMenuToggle} aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} aria-controls="primary-sidebar">
        {mobileMenuOpen
          ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>}
      </button>
      <Link className="brand" to={home}><img className="brand-logo" src="/nemsu-docs-mark.svg" alt="" /><span>NEMSU Docs</span></Link>
      <div className="navbar-breadcrumb" aria-label="Breadcrumb">
        <span>Workspace</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
        <span aria-current="page">{breadcrumb}</span>
      </div>
      <div className="nav-actions">
        <button className="theme-toggle" type="button" onClick={onToggleDarkMode} aria-pressed={darkMode} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
          {darkMode
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" /></svg>}
          <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <NotificationDropdown />
        {user && <div className="nav-user"><span className="nav-user-name">{user.full_name}</span><Link className="avatar-button" title="View profile" aria-label="View profile" to="/profile">{user.full_name?.[0] || 'U'}</Link></div>}
      </div>
    </header>
  )
}
