import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { coforgeService } from '../../services/coforgeService'
import type { AuthSession, UserRole } from '../../types'
import { AuthContext, type OAuthProvider, type OAuthResult } from './authContextStore'

const PENDING_ROLE_KEY = 'coforge_pending_oauth_role'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const queryClient = useQueryClient()

  const refreshSession = async () => {
    const current = await coforgeService.getSession()
    setSession(current)
  }

  useEffect(() => {
    let mounted = true

    const init = async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession()
        if (data.session?.user && mounted) {
          const user = data.session.user
          const synced = await coforgeService.syncOAuthSession({
            userId: user.id,
            email: user.email ?? '',
            displayName:
              (user.user_metadata?.full_name as string | undefined) ??
              (user.user_metadata?.name as string | undefined) ??
              user.email?.split('@')[0] ??
              'Member',
          })
          setSession(synced)
          setIsLoading(false)
          return
        }
      }

      const current = await coforgeService.getSession()
      if (mounted) {
        setSession(current)
        setIsLoading(false)
      }
    }

    void init()

    const subscription = supabase?.auth.onAuthStateChange(async (_event, sbSession) => {
      if (sbSession?.user) {
        const user = sbSession.user
        const synced = await coforgeService.syncOAuthSession({
          userId: user.id,
          email: user.email ?? '',
          displayName:
            (user.user_metadata?.full_name as string | undefined) ??
            (user.user_metadata?.name as string | undefined) ??
            user.email?.split('@')[0] ??
            'Member',
        })
        setSession(synced)
      } else {
        const signedOut = await coforgeService.signOut()
        setSession(signedOut)
      }
      await queryClient.invalidateQueries()
    })

    return () => {
      mounted = false
      subscription?.data.subscription.unsubscribe()
    }
  }, [queryClient])

  const signInWithOAuth = async (
    provider: OAuthProvider,
    intendedRole?: UserRole,
  ): Promise<OAuthResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error:
          'Authentication requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY configured in your .env file.',
      }
    }

    if (intendedRole) {
      try {
        window.localStorage.setItem(PENDING_ROLE_KEY, intendedRole)
      } catch {
        // ignore storage error
      }
    }

    const redirectUrl = `${window.location.origin}/onboarding${
      intendedRole ? `?role=${intendedRole}` : ''
    }`

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: redirectUrl,
      },
    })

    if (error) {
      return { ok: false, error: error.message }
    }

    return { ok: true }
  }

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    const updated = await coforgeService.signOut()
    setSession(updated)
    await queryClient.invalidateQueries()
    toast.info('Signed out successfully')
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        isSupabaseReady: isSupabaseConfigured,
        signInWithOAuth,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
