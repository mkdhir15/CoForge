import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { GitHubIcon } from '../../components/BrandIcons'
import { fadeUpVariants, staggerContainerVariants } from '../../lib/motion'
import { cn } from '../../lib/utils'
import type { UserRole } from '../../types'
import { useAuth } from './authContextStore'

const PENDING_ROLE_KEY = 'coforge_pending_oauth_role'

function getSavedRole(): UserRole | null {
  try {
    const val = window.localStorage.getItem(PENDING_ROLE_KEY)
    return val === 'founder' || val === 'builder' ? val : null
  } catch {
    return null
  }
}

export function AuthPage() {
  const [searchParams] = useSearchParams()
  const { session, isSupabaseReady, signInWithOAuth, signInWithEmail, signUpWithEmail } = useAuth()

  const initialMode: 'signup' | 'signin' =
    searchParams.get('mode') === 'signin' ? 'signin' : 'signup'
  const initialRole: UserRole =
    searchParams.get('role') === 'founder'
      ? 'founder'
      : searchParams.get('role') === 'builder'
        ? 'builder'
        : getSavedRole() ?? 'builder'

  const [mode, setMode] = useState<'signup' | 'signin'>(initialMode)
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [confirmationSent, setConfirmationSent] = useState(false)

  // Post-login intelligent redirect
  if (session?.isAuthenticated) {
    if (session.onboardingComplete && session.role) {
      if (
        session.verificationStatus === 'pending' ||
        session.verificationStatus === 'rejected'
      ) {
        return <Navigate to="/profile" replace />
      }
      return <Navigate to="/discover" replace />
    }
    return <Navigate to={`/onboarding?role=${selectedRole}`} replace />
  }

  const handleOAuth = async (provider: 'google' | 'github') => {
    setAuthError(null)
    setConfirmationSent(false)
    setIsSubmitting(true)
    try {
      const result = await signInWithOAuth(
        provider,
        mode === 'signup' ? selectedRole : undefined,
      )
      if (!result.ok) {
        const message =
          result.error ?? `Unable to start ${provider} sign-in. Please check Supabase Auth settings.`
        setAuthError(message)
        toast.error(message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setAuthError(null)
    setConfirmationSent(false)

    if (!email.trim() || password.length < 6) {
      setAuthError('Enter a valid email address and a password of at least 6 characters.')
      return
    }

    setIsSubmitting(true)
    try {
      const result =
        mode === 'signup'
          ? await signUpWithEmail(email, password, selectedRole)
          : await signInWithEmail(email, password)

      if (!result.ok) {
        const msg = result.error ?? 'Authentication failed.'
        setAuthError(msg)
        toast.error(msg)
        return
      }

      if (result.needsEmailConfirmation) {
        setConfirmationSent(true)
        toast.success('Check your inbox to verify your email address!')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        <motion.div variants={fadeUpVariants} className="space-y-3 text-center">
          <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Verified Startup & Builder Access
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            {mode === 'signup' ? 'Create Your CoForge Account' : 'Sign In to CoForge'}
          </h1>
          <p className="mx-auto max-w-xl text-sm text-zinc-600">
            {mode === 'signup'
              ? 'Step 1: Choose your role. Step 2: Sign up via Google, GitHub, or Email to enter onboarding.'
              : 'Welcome back. Sign in via Google, GitHub, or Email to jump into your workspace.'}
          </p>

          {/* Create Account vs Sign In Tab Switcher */}
          <div className="mx-auto mt-4 inline-flex rounded-full border border-zinc-200 bg-[#F4F4F5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setAuthError(null)
              }}
              className={cn(
                'rounded-full px-5 py-2 text-xs font-semibold transition',
                mode === 'signup'
                  ? 'bg-zinc-900 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900',
              )}
            >
              Create Account (New User)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setAuthError(null)
              }}
              className={cn(
                'rounded-full px-5 py-2 text-xs font-semibold transition',
                mode === 'signin'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900',
              )}
            >
              Sign In (Existing Account)
            </button>
          </div>
        </motion.div>

        {/* Step 1: Role Cards (shown for Create Account) */}
        {mode === 'signup' && (
          <motion.div variants={fadeUpVariants} className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedRole('founder')}
              className={cn(
                'group rounded-2xl border p-6 text-left transition daylight-card-shadow',
                selectedRole === 'founder'
                  ? 'border-zinc-900 bg-[#FAFAFA] ring-1 ring-zinc-900'
                  : 'border-zinc-200 bg-white hover:border-zinc-300',
              )}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-[#EEF2FF] text-indigo-700">
                  <Briefcase className="h-5 w-5" />
                </div>
                {selectedRole === 'founder' && (
                  <CheckCircle2 className="h-5 w-5 text-zinc-900" />
                )}
              </div>
              <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                Startup Founder
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                Browse GitHub-verified builders, inspect shipped repositories, and connect under our
                Zero-Fee Pledge.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole('builder')}
              className={cn(
                'group rounded-2xl border p-6 text-left transition daylight-card-shadow',
                selectedRole === 'builder'
                  ? 'border-zinc-900 bg-[#FAFAFA] ring-1 ring-zinc-900'
                  : 'border-zinc-200 bg-white hover:border-zinc-300',
              )}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#BEF264] bg-[#D9F99D] text-[#1A2E05]">
                  <Code2 className="h-5 w-5" />
                </div>
                {selectedRole === 'builder' && (
                  <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                )}
              </div>
              <h2 className="text-lg font-bold tracking-tight text-zinc-900">
                Verified Builder
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                Discover domain-verified startups and let your GitHub repos, live builds, and resume
                speak for you.
              </p>
            </button>
          </motion.div>
        )}

        {/* Auth Methods Card */}
        <motion.div
          variants={fadeUpVariants}
          className="rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow sm:p-8"
        >
          <div className="mb-6">
            <h3 className="text-base font-bold tracking-tight text-zinc-900">
              {mode === 'signup'
                ? `Step 2: Sign Up as ${selectedRole === 'founder' ? 'Startup Founder' : 'Verified Builder'}`
                : 'Sign In to Your Existing Account'}
            </h3>
            <p className="mt-1 text-xs text-zinc-600">
              {mode === 'signup'
                ? 'Newly created accounts continue directly into Role Onboarding & Trust Verification.'
                : 'First-time OAuth visitors are guided automatically into Role Selection & Onboarding.'}
            </p>
          </div>

          {!isSupabaseReady && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Supabase Environment Required</p>
                <p className="mt-0.5 text-amber-800">
                  Add <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> to
                  your <code className="font-mono font-semibold">.env</code> file to enable live
                  authentication.
                </p>
              </div>
            </div>
          )}

          {authError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{authError}</p>
            </div>
          )}

          {confirmationSent && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-xs text-[#059669]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Verification email sent! Confirm your inbox link and you will be routed directly to
                complete your profile.
              </p>
            </div>
          )}

          {/* OAuth Providers */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleOAuth('google')}
              className="inline-flex items-center justify-center gap-2.5 rounded-full border border-zinc-200 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-900 shadow-2xs transition hover:bg-zinc-50 disabled:opacity-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-bold text-white">
                G
              </span>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleOAuth('github')}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-zinc-900 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <GitHubIcon className="h-4 w-4" />
              <span>Continue with GitHub</span>
            </button>
          </div>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Or with Email & Password
            </span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-zinc-200 bg-[#F8FAFC] px-6 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-50"
            >
              <Mail className="h-4 w-4 text-zinc-600" />
              <span>{mode === 'signup' ? 'Create Account with Email' : 'Sign In with Email'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.div>
      </motion.div>
    </div>
  )
}
