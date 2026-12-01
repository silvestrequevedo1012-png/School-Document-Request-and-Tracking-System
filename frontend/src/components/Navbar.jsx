import { Link, useLocation } from 'react-router-dom'
import NotificationDropdown from './NotificationDropdown'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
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
      <Link className="brand" to={home}><img className="brand-logo" src="/nemsu-docs-mark.svg" alt="" /><span>NEMSU Docs</span></Link>
      <div className="navbar-breadcrumb" aria-label="Breadcrumb">
        <span>Workspace</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
        <span aria-current="page">{breadcrumb}</span>
      </div>
      <div className="nav-actions">
        <NotificationDropdown />
        {user && <div className="nav-user"><span className="nav-user-name">{user.full_name}</span><Link className="avatar-button" title="View profile" aria-label="View profile" to="/profile">{user.full_name?.[0] || 'U'}</Link></div>}
      </div>
    </header>
  )
}
