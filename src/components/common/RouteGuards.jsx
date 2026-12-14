import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { PageLoader } from './Feedback'

/** UX guard only. Real protection is Row Level Security + role checks inside database functions. */
export function RequireAuth() {
  const { user, initializing } = useAuth()
  const loc = useLocation()
  if (initializing) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />
  return <Outlet />
}

export function RequireStaff() {
  const { user, isStaff, role, initializing } = useAuth()
  const loc = useLocation()
  if (initializing || (user && role === null)) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (!isStaff) return <Navigate to="/" replace />
  return <Outlet />
}
