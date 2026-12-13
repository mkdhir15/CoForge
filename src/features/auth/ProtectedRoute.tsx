import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './authContextStore'

interface ProtectedRouteProps {
  children: ReactNode
  requireOnboarding?: boolean
}

export function ProtectedRoute({
  children,
  requireOnboarding = false,
}: ProtectedRouteProps) {
  const { session, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-zinc-500">
        Verifying session...
      </div>
    )
  }

  if (!session?.isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/auth?mode=signin&redirect=${redirect}`} replace />
  }

  if (requireOnboarding && (!session.onboardingComplete || !session.role)) {
    return <Navigate to="/onboarding" replace />
  }

  return <>{children}</>
}
