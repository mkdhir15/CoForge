import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Code2,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '../../components/Badge'
import { GitHubIcon } from '../../components/BrandIcons'
import { fadeUpVariants, staggerContainerVariants } from '../../lib/motion'
import { cn } from '../../lib/utils'
import type { UserRole } from '../../types'
import { useAuth } from './authContextStore'

export function AuthPage() {
  const [searchParams] = useSearchParams()
  const { session, isSupabaseReady, signInWithOAuth } = useAuth()

  const initialRole: UserRole =
    searchParams.get('role') === 'founder' ? 'founder' : 'builder'
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  if (session?.isAuthenticated) {
    if (session.onboardingComplete && session.role) {
      return <Navigate to="/discover" replace />
    }
    return <Navigate to={`/onboarding?role=${selectedRole}`} replace />
  }

  const handleOAuth = async (provider: 'google' | 'github') => {
    setAuthError(null)
    setIsSubmitting(true)
    try {
      const result = await signInWithOAuth(provider, selectedRole)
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        <motion.div variants={fadeUpVariants} className="space-y-3 text-center">
          <Badge variant="trust" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            Sign In to CoForge
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Authenticate with Google or GitHub
          </h1>
          <p className="mx-auto max-w-xl text-sm text-zinc-600">
            Select how you are joining CoForge and sign in to set up your verified Founder or
            Builder profile.
          </p>
        </motion.div>

        {/* Role Selection Before OAuth */}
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
              I’m a Startup Founder
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              Discover GitHub-verified builders, inspect shipped repositories and live demos, and
              connect directly with candidates.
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
              I’m a Verified Builder
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
              Explore domain-verified startups and showcase your GitHub repositories, live builds,
              and engineering experience.
            </p>
          </button>
        </motion.div>

        {/* OAuth Sign-In Panel */}
        <motion.div
          variants={fadeUpVariants}
          className="rounded-2xl border border-zinc-200 bg-white p-6 daylight-card-shadow sm:p-8"
        >
          <div className="mb-6">
            <h3 className="text-base font-bold tracking-tight text-zinc-900">
              Continue as {selectedRole === 'founder' ? 'Startup Founder' : 'Verified Builder'}
            </h3>
            <p className="mt-1 text-xs text-zinc-600">
              You will complete your {selectedRole} profile immediately after signing in.
            </p>
          </div>

          {!isSupabaseReady && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Supabase OAuth Environment Required</p>
                <p className="mt-0.5 text-amber-800">
                  Add <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> to
                  your <code className="font-mono font-semibold">.env</code> file to enable live
                  Google and GitHub authentication.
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
        </motion.div>
      </motion.div>
    </div>
  )
}
