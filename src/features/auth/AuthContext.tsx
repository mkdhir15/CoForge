import { useEffect, useState, type ReactNode } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import { coforgeService } from '../../services/coforgeService'
import { SIGNED_OUT_SESSION } from '../../services/mockData'
import type { AuthSession, UserRole } from '../../types'
import { AuthContext, type AuthActionResult, type OAuthProvider } from './authContextStore'

const PENDING_ROLE_KEY = 'coforge_pending_oauth_role'
const CAPACITOR_CALLBACK_URL = 'io.supabase.coforge://login-callback/'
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

function getUserDisplayName(user: { email?: string; user_metadata?: Record<string, unknown> }): string {
  return (
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    user.email?.split('@')[0] ??
    'Member'
  )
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
                displayName: getUserDisplayName(user),
              }),
              AUTH_INIT_TIMEOUT_MS,
              {
                isAuthenticated: true,
                role: null,
                userId: user.id,
                displayName: getUserDisplayName(user),
                email: user.email ?? '',
                onboardingComplete: false,
                verificationStatus: null,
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
              displayName: getUserDisplayName(user),
            }),
            AUTH_INIT_TIMEOUT_MS,
            {
              isAuthenticated: true,
              role: null,
              userId: user.id,
              displayName: getUserDisplayName(user),
              email: user.email ?? '',
              onboardingComplete: false,
              verificationStatus: null,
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

    // Capacitor Android deep-link OAuth handler (io.supabase.coforge://login-callback/)
    let capListenerPromise: ReturnType<typeof CapApp.addListener> | null = null
    if (Capacitor.isNativePlatform() && supabase) {
      capListenerPromise = CapApp.addListener('appUrlOpen', async ({ url }) => {
        if (!url.startsWith('io.supabase.coforge://login-callback')) return
        try {
          const parsed = new URL(url)
          const code = parsed.searchParams.get('code')
          if (code && supabase) {
            await supabase.auth.exchangeCodeForSession(code)
          } else if (parsed.hash && supabase) {
            const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''))
            const access_token = hashParams.get('access_token')
            const refresh_token = hashParams.get('refresh_token')
            if (access_token && refresh_token) {
              await supabase.auth.setSession({ access_token, refresh_token })
            }
          }
        } catch {
          toast.error('Failed to complete mobile sign-in callback.')
        } finally {
          await Browser.close().catch(() => undefined)
        }
      })
    }

    return () => {
      mounted = false
      subscription?.data.subscription.unsubscribe()
      if (capListenerPromise) {
        void capListenerPromise.then((handle) => handle.remove()).catch(() => undefined)
      }
    }
  }, [queryClient])

  const signInWithOAuth = async (
    provider: OAuthProvider,
    intendedRole?: UserRole,
  ): Promise<AuthActionResult> => {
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

    const isNative = Capacitor.isNativePlatform()
    const redirectTo = isNative
      ? CAPACITOR_CALLBACK_URL
      : `${window.location.origin}/auth`

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
        skipBrowserRedirect: isNative,
      },
    })

    if (error) {
      return { ok: false, error: error.message }
    }

    if (isNative && data.url) {
      await Browser.open({ url: data.url })
    }

    return { ok: true }
  }

  const signInWithEmail = async (
    email: string,
    password: string,
  ): Promise<AuthActionResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error:
          'Authentication requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY configured in your .env file.',
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      return { ok: false, error: error.message }
    }

    if (data.user) {
      const synced = await coforgeService.syncOAuthSession({
        userId: data.user.id,
        email: data.user.email ?? email.trim(),
        displayName: getUserDisplayName(data.user),
      })
      setSession(synced)
    }

    return { ok: true }
  }

  const signUpWithEmail = async (
    email: string,
    password: string,
    intendedRole: UserRole,
  ): Promise<AuthActionResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        error:
          'Authentication requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY configured in your .env file.',
      }
    }

    try {
      window.localStorage.setItem(PENDING_ROLE_KEY, intendedRole)
    } catch {
      // ignore
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: { intended_role: intendedRole },
      },
    })

    if (error) {
      return { ok: false, error: error.message }
    }

    if (data.user && data.session) {
      const synced = await coforgeService.syncOAuthSession({
        userId: data.user.id,
        email: data.user.email ?? email.trim(),
        displayName: getUserDisplayName(data.user),
      })
      setSession(synced)
      return { ok: true }
    }

    return { ok: true, needsEmailConfirmation: true }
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
        signInWithEmail,
        signUpWithEmail,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
