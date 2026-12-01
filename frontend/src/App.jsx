import { useCallback, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import CompleteProfile from './pages/CompleteProfile'
import Dashboard from './pages/Dashboard'
import NewRequest from './pages/NewRequest'
import RequestHistory from './pages/RequestHistory'
import RequestDetails from './pages/RequestDetails'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import AdminDashboard from './pages/AdminDashboard'
import AdminRequests from './pages/AdminRequests'
import AdminRequestDetails from './pages/AdminRequestDetails'
import AdminUsers from './pages/AdminUsers'
import AdminEmail from './pages/AdminEmail'
import AdminAuditLogs from './pages/AdminAuditLogs'
import { useAuth } from './context/AuthContext'

const THEME_STORAGE_KEY = 'nemsu-docs-theme'

function AppShell({ children, darkMode, onToggleDarkMode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), [])
  return <div className={`app-shell${darkMode ? ' dark-mode' : ''}`}><Navbar darkMode={darkMode} onToggleDarkMode={onToggleDarkMode} mobileMenuOpen={mobileMenuOpen} onMenuToggle={() => setMobileMenuOpen(open => !open)} /><div className="app-layout"><Sidebar mobileOpen={mobileMenuOpen} onClose={closeMobileMenu} /><main className="main-content">{children}</main></div></div>
}

function RoleHome() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'Administrator') return <Navigate to="/admin/users" replace />
  if (user.role === 'Registrar') return <Navigate to="/admin" replace />
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) === 'dark')
  const toggleDarkMode = () => setDarkMode(current => {
    const next = !current
    localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light')
    return next
  })
  const protectedPage = (page, allowedRoles, allowIncompleteProfile = false) => <ProtectedRoute allowedRoles={allowedRoles} allowIncompleteProfile={allowIncompleteProfile}><AppShell darkMode={darkMode} onToggleDarkMode={toggleDarkMode}>{page}</AppShell></ProtectedRoute>
  const users = ['User']
  const administrators = ['Administrator']
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/admin/login" element={<Login />} />
    <Route path="/complete-profile" element={protectedPage(<CompleteProfile />, undefined, true)} />
    <Route path="/dashboard" element={protectedPage(<Dashboard />, users)} />
    <Route path="/requests" element={protectedPage(<RequestHistory />, users)} />
    <Route path="/requests/new" element={protectedPage(<NewRequest />, users)} />
    <Route path="/requests/:requestId" element={protectedPage(<RequestDetails />, users)} />
    <Route path="/notifications" element={protectedPage(<Notifications />)} />
    <Route path="/profile" element={protectedPage(<Profile />)} />
    <Route path="/admin" element={protectedPage(<AdminDashboard />, ['Registrar'])} />
    <Route path="/admin/requests" element={protectedPage(<AdminRequests />, ['Registrar', 'Administrator'])} />
    <Route path="/admin/requests/:requestId" element={protectedPage(<AdminRequestDetails />, ['Registrar', 'Administrator'])} />
    <Route path="/admin/users" element={protectedPage(<AdminUsers />, administrators)} />
    <Route path="/admin/email" element={protectedPage(<AdminEmail />, administrators)} />
    <Route path="/admin/audit-logs" element={protectedPage(<AdminAuditLogs />, administrators)} />
    <Route path="*" element={<RoleHome />} />
  </Routes>
}
