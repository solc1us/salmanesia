import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/auth.js'

export default function RequireRole({ role }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <p role="status">Memeriksa sesi…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return <Outlet key={user.id} />
}
