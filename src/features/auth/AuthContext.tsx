import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { coforgeService } from '../../services/coforgeService'
import { SIGNED_OUT_SESSION } from '../../services/mockData'
import type { AuthSession, UserRole } from '../../types'
import { AuthContext, type OAuthProvider, type OAuthResult } from './authContextStore'

const PENDING_ROLE_KEY = 'coforge_pending_oauth_role'
const AUTH_INIT_TIMEOUT_MS = 3000

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timerId = 0
  return Promise.race([
    promise,
    new Promise<T>((resolve) => {
      timerId = window.setTimeout(() => resolve(fallback), ms)
    }),
  ]).finally(() => {
    window.clearTimeout(timerId)
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>(SIGNED_OUT_SESSION)
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const queryClient = useQueryClient()

  const refreshSession = async () => {
    try {
      const current = await withTimeout(
        coforgeService.getSession(),
        AUTH_INIT_TIMEOUT_MS,
        SIGNED_OUT_SESSION,
      )
      setSession(current)
    } catch {
      setSession(SIGNED_OUT_SESSION)
    }
  }

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        if (supabase) {
          const authRes = await withTimeout(
            supabase.auth.getSession(),
            AUTH_INIT_TIMEOUT_MS,
            { data: { session: null }, error: null },
          )

          const user = authRes.data.session?.user
          if (user && mounted) {
            const synced = await withTimeout(
              coforgeService.syncOAuthSession({
                userId: user.id,
                email: user.email ?? '',
                displayName:
                  (user.user_metadata?.full_name as string | undefined) ??
                  (user.user_metadata?.name as string | undefined) ??
                  user.email?.split('@')[0] ??
                  'Member',
              }),
              AUTH_INIT_TIMEOUT_MS,
              {
                isAuthenticated: true,
                role: null,
                userId: user.id,
                displayName:
                  (user.user_metadata?.full_name as string | undefined) ??
                  user.email?.split('@')[0] ??
                  'Member',
                email: user.email ?? '',
                onboardingComplete: false,
              },
            )
            if (mounted) setSession(synced)
            return
          }
        }

        const current = await withTimeout(
          coforgeService.getSession(),
          AUTH_INIT_TIMEOUT_MS,
          SIGNED_OUT_SESSION,
        )
        if (mounted) setSession(current)
      } catch {
        if (mounted) setSession(SIGNED_OUT_SESSION)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    void init()

    const subscription = supabase?.auth.onAuthStateChange(async (_event, sbSession) => {
      try {
        if (sbSession?.user) {
          const user = sbSession.user
          const synced = await withTimeout(
            coforgeService.syncOAuthSession({
              userId: user.id,
              email: user.email ?? '',
              displayName:
                (user.user_metadata?.full_name as string | undefined) ??
                (user.user_metadata?.name as string | undefined) ??
                user.email?.split('@')[0] ??
                'Member',
            }),
            AUTH_INIT_TIMEOUT_MS,
            {
              isAuthenticated: true,
              role: null,
              userId: user.id,
              displayName:
                (user.user_metadata?.full_name as string | undefined) ??
                user.email?.split('@')[0] ??
                'Member',
              email: user.email ?? '',
              onboardingComplete: false,
            },
          )
          if (mounted) setSession(synced)
        } else {
          coforgeService.clearCachedSession()
          if (mounted) setSession(SIGNED_OUT_SESSION)
        }
        await queryClient.invalidateQueries()
      } catch {
        if (mounted) setSession(SIGNED_OUT_SESSION)
      }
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
    try {
      const updated = await coforgeService.signOut()
      setSession(updated)
      await queryClient.invalidateQueries()
      toast.info('Signed out successfully')
    } catch {
      coforgeService.clearCachedSession()
      setSession(SIGNED_OUT_SESSION)
    }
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
