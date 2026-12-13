import { createContext, useContext } from 'react'
import type { AuthSession, UserRole } from '../../types'

export type OAuthProvider = 'google' | 'github'

export interface OAuthResult {
  ok: boolean
  error?: string
}

export interface AuthContextValue {
  session: AuthSession | null
  isLoading: boolean
  isSupabaseReady: boolean
  signInWithOAuth: (provider: OAuthProvider, intendedRole?: UserRole) => Promise<OAuthResult>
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
