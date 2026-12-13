import { createContext, useContext } from 'react'
import type { AuthSession, UserRole } from '../../types'

export type OAuthProvider = 'google' | 'github'

export interface AuthActionResult {
  ok: boolean
  error?: string
  needsEmailConfirmation?: boolean
}

export interface AuthContextValue {
  session: AuthSession | null
  isLoading: boolean
  isSupabaseReady: boolean
  signInWithOAuth: (provider: OAuthProvider, intendedRole?: UserRole) => Promise<AuthActionResult>
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>
  signUpWithEmail: (
    email: string,
    password: string,
    intendedRole: UserRole,
  ) => Promise<AuthActionResult>
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
