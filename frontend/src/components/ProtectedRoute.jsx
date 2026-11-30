import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from './LoadingSpinner'

export default function ProtectedRoute({ children, allowedRoles, allowIncompleteProfile = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <LoadingSpinner />
  if (!user) return <Navigate to={location.pathname.startsWith('/admin') ? '/admin/login' : '/login'} replace />
  const home = user.role === 'User'
    ? '/dashboard'
    : user.role === 'Registrar'
      ? '/admin'
      : '/admin/users'
  if (user.profile_complete === false && !allowIncompleteProfile) return <Navigate to="/complete-profile" replace />
  if (user.profile_complete !== false && allowIncompleteProfile) return <Navigate to={home} replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to={home} replace />
  return children
}
