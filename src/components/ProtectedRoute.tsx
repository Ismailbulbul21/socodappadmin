import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { LoadingState } from './ui'

export function ProtectedRoute() {
  const { session, loading, isAdmin, user } = useAuth()

  if (loading) return <LoadingState label="Checking session…" />

  if (!session) return <Navigate to="/login" replace />

  if (!isAdmin) {
    const hasMetadataAdmin =
      user?.app_metadata?.role === 'admin' || user?.user_metadata?.role === 'admin'
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950 p-6">
        <div className="max-w-md rounded-xl border border-amber-500/30 bg-navy-900 p-6 text-center">
          <h1 className="text-lg font-semibold text-white">Admin access required</h1>
          <p className="mt-2 text-sm text-slate-400">
            {hasMetadataAdmin
              ? 'Your account has an admin flag but the server did not confirm it. Try signing out and back in after your admin role was assigned.'
              : 'This account is not marked as admin. Set app_metadata.role = "admin" in Supabase Auth for operator accounts.'}
          </p>
        </div>
      </div>
    )
  }

  return <Outlet />
}
